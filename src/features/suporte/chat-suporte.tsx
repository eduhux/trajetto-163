"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Headset, Loader2, X } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { TOPICOS_SUPORTE, buscarTopico, querAtendente, type TopicoSuporte } from "@/config/suporte";
import { cn } from "@/lib/utils";

interface Msg {
  id: string;
  autor: "usuario" | "admin" | "assistente";
  texto: string;
  link?: TopicoSuporte["link"];
  /** Depois desta resposta, oferece falar com a equipe. */
  oferecerEquipe?: boolean;
}

let seq = 0;
const novoId = () => `local-${++seq}`;

async function api(metodo: "GET" | "POST", corpo?: object, q = "") {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  const res = await fetch(`/api/suporte${q}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${await u.getIdToken()}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const d = (await res.json().catch(() => ({}))) as {
    status?: string | null;
    mensagens?: Msg[];
    naoLidas?: number;
    erro?: string;
  };
  if (!res.ok) throw new Error(d.erro ?? "Falha.");
  return d;
}

const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/**
 * Suporte do Trajjeto: um assistente responde as dúvidas comuns na hora e,
 * quando precisa de uma pessoa, a conversa vai para a equipe, que responde
 * pelo painel admin. A resposta chega aqui e nos avisos.
 */
export function ChatSuporte() {
  const { perfil } = useAuth();
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState<"assistente" | "equipe">("assistente");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [naoLidas, setNaoLidas] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const fimRef = useRef<HTMLDivElement>(null);

  const motorista = perfil?.tipoConta === "motorista";
  const sugestoes = useMemo(
    () =>
      TOPICOS_SUPORTE.filter((t) => !t.publico || t.publico === (motorista ? "motorista" : "cliente")).slice(0, 6),
    [motorista],
  );

  const saudacao = useCallback(
    (): Msg => ({
      id: novoId(),
      autor: "assistente",
      texto: `Oi, ${perfil?.nomeCompleto?.split(" ")[0] ?? ""}! Sou o assistente do Trajjeto. Escolha uma dúvida abaixo ou escreva a sua. Se precisar, eu passo para a equipe.`,
    }),
    [perfil?.nomeCompleto],
  );

  // Ao abrir: se já existe conversa com a equipe em andamento, mostra ela.
  const carregar = useCallback(async () => {
    try {
      const d = await api("GET");
      if (d.status && d.status !== "resolvido" && d.mensagens?.length) {
        setModo("equipe");
        setMsgs(d.mensagens);
      } else if (d.status === "resolvido" && d.mensagens?.length) {
        setModo("assistente");
        setMsgs([...d.mensagens.slice(-6), saudacao()]);
      } else {
        setModo("assistente");
        setMsgs((m) => (m.length ? m : [saudacao()]));
      }
      setNaoLidas(0);
    } catch {
      setMsgs((m) => (m.length ? m : [saudacao()]));
    }
  }, [saudacao]);

  useEffect(() => {
    if (aberto) carregar();
  }, [aberto, carregar]);

  // Abre sozinho quando a pessoa chega pelo aviso de resposta (?suporte=1).
  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("suporte") === "1") {
      setAberto(true);
    }
  }, [pathname]);

  // Com o chat aberto falando com a equipe, busca resposta nova de tempos em tempos.
  useEffect(() => {
    if (!aberto || modo !== "equipe") return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      api("GET")
        .then((d) => d.mensagens && setMsgs(d.mensagens))
        .catch(() => {});
    }, 15_000);
    return () => clearInterval(t);
  }, [aberto, modo]);

  // Fechado: só confere se chegou resposta, para mostrar o número no botão.
  useEffect(() => {
    if (aberto || !perfil) return;
    const conferir = () => {
      if (document.visibilityState !== "visible") return;
      api("GET", undefined, "?contar=1")
        .then((d) => setNaoLidas(d.naoLidas ?? 0))
        .catch(() => {});
    };
    conferir();
    const t = setInterval(conferir, 90_000);
    return () => clearInterval(t);
  }, [aberto, perfil]);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, aberto]);

  // A conversa do chat do frete já ocupa o rodapé da tela.
  if (!perfil || pathname?.startsWith("/mensagens/")) return null;

  function responderAssistente(pergunta: string) {
    const usuario: Msg = { id: novoId(), autor: "usuario", texto: pergunta };
    if (querAtendente(pergunta)) {
      setMsgs((m) => [
        ...m,
        usuario,
        {
          id: novoId(),
          autor: "assistente",
          texto: "Claro. Toque em Falar com a equipe e escreva o que aconteceu; uma pessoa responde por aqui.",
          oferecerEquipe: true,
        },
      ]);
      return;
    }
    const t = buscarTopico(pergunta);
    setMsgs((m) => [
      ...m,
      usuario,
      t
        ? { id: novoId(), autor: "assistente", texto: t.resposta, link: t.link, oferecerEquipe: true }
        : {
            id: novoId(),
            autor: "assistente",
            texto: "Não achei uma resposta pronta para isso. Quer mandar a sua pergunta para a equipe?",
            oferecerEquipe: true,
          },
    ]);
  }

  async function enviarParaEquipe(mensagem: string) {
    setEnviando(true);
    setErro(null);
    try {
      // O que já foi conversado com o assistente vai junto, como contexto.
      const contexto =
        modo === "assistente"
          ? msgs
              .filter((m) => m.id.startsWith("local-") && m.autor !== "admin")
              .slice(-6)
              .map((m) => `${m.autor === "usuario" ? "Pessoa" : "Assistente"} (${hora()}): ${m.texto}`)
              .join("\n")
          : undefined;
      const d = await api("POST", { texto: mensagem, contexto });
      setModo("equipe");
      setMsgs(d.mensagens ?? []);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setEnviando(false);
    }
  }

  function enviar() {
    const t = texto.trim();
    if (!t || enviando) return;
    setTexto("");
    if (modo === "equipe") enviarParaEquipe(t);
    else responderAssistente(t);
  }

  function falarComEquipe() {
    const ultima = [...msgs].reverse().find((m) => m.autor === "usuario" && m.id.startsWith("local-"));
    if (ultima) {
      enviarParaEquipe(ultima.texto);
    } else {
      setModo("equipe");
      setMsgs((m) => [
        ...m,
        { id: novoId(), autor: "assistente", texto: "Escreva o que aconteceu. A equipe responde por aqui e você recebe um aviso." },
      ]);
    }
  }

  return (
    <>
      <AnimatePresence>
        {aberto && (
          <motion.section
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-foreground/[0.08] bg-card shadow-2xl sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[560px] sm:w-[380px] sm:rounded-2xl"
            aria-label="Suporte do Trajjeto"
          >
            <header className="flex items-center justify-between gap-3 bg-carbon-900 px-4 py-3 text-white">
              <div>
                <p className="text-sm font-medium">Suporte Trajjeto 163</p>
                <p className="text-xs text-white/60">
                  {modo === "equipe" ? "Você está falando com a equipe" : "Assistente com respostas na hora"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAberto(false)}
                aria-label="Fechar suporte"
                className="rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {msgs.map((m) => (
                <div key={m.id} className={cn("flex", m.autor === "usuario" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                      m.autor === "usuario"
                        ? "rounded-br-md bg-trajetto text-white"
                        : m.autor === "admin"
                          ? "rounded-bl-md border border-trajetto/30 bg-trajetto/[0.07]"
                          : "rounded-bl-md bg-secondary",
                    )}
                  >
                    {m.autor === "admin" && <p className="mb-0.5 text-[11px] font-medium text-trajetto">Equipe Trajjeto</p>}
                    {m.texto}
                    {m.link && (
                      <Link
                        href={m.link.href}
                        onClick={() => setAberto(false)}
                        className="mt-2 block font-medium text-trajetto underline-offset-4 hover:underline"
                      >
                        {m.link.rotulo}
                      </Link>
                    )}
                    {m.oferecerEquipe && modo === "assistente" && m.id === msgs[msgs.length - 1]?.id && (
                      <button
                        type="button"
                        onClick={falarComEquipe}
                        disabled={enviando}
                        className="mt-2 block rounded-md border border-foreground/15 bg-card px-2.5 py-1 text-xs font-medium hover:bg-background"
                      >
                        Falar com a equipe
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {modo === "assistente" && !msgs.some((m) => m.autor === "usuario") && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {sugestoes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => responderAssistente(t.titulo)}
                      className="rounded-full border border-foreground/[0.12] px-3 py-1.5 text-left text-xs hover:bg-secondary"
                    >
                      {t.titulo}
                    </button>
                  ))}
                </div>
              )}
              {modo === "equipe" && (
                <p className="text-center text-[11px] text-muted-foreground">
                  A equipe responde em horário comercial. Você recebe um aviso quando chegar a resposta.
                </p>
              )}
              <div ref={fimRef} />
            </div>

            {erro && <p className="px-4 pb-1 text-xs text-destructive">{erro}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviar();
              }}
              className="flex items-end gap-2 border-t border-foreground/[0.08] p-3"
            >
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    enviar();
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder={modo === "equipe" ? "Escreva para a equipe" : "Escreva sua dúvida"}
                className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                type="submit"
                disabled={!texto.trim() || enviando}
                aria-label="Enviar"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-trajetto text-white disabled:opacity-40"
              >
                {enviando ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-label={aberto ? "Fechar suporte" : "Abrir suporte"}
        className={cn(
          "fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-carbon-900 text-white shadow-lg transition-transform hover:scale-105 sm:bottom-6 sm:right-6",
          aberto && "max-sm:hidden",
        )}
      >
        {aberto ? <X className="size-6" /> : <Headset className="size-6" />}
        {!aberto && naoLidas > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-[#f2b134] font-mono text-[11px] font-semibold text-carbon-900">
            {naoLidas}
          </span>
        )}
      </button>
    </>
  );
}
