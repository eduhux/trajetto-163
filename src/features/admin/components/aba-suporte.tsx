"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, Send } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BarraFiltro, Vazio } from "./comuns";
import { combina } from "@/features/admin/lib/dados";
import { EsqueletoLinhas } from "@/components/shared/esqueletos";

interface Conversa {
  uid: string;
  nome: string;
  email: string;
  tipoConta: string;
  status: "aberto" | "respondido" | "resolvido";
  ultimaMensagem: string;
  naoLidas: number;
  atualizadoEm: number;
}

interface Mensagem {
  id: string;
  autor: "usuario" | "admin" | "assistente";
  texto: string;
  em: number;
}

async function api(metodo: "GET" | "POST", q = "", corpo?: object) {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  const res = await fetch(`/api/admin/suporte${q}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${await u.getIdToken()}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((d as { erro?: string }).erro ?? "Falha.");
  return d as { conversas?: Conversa[]; mensagens?: Mensagem[]; status?: string };
}

const quando = (ms: number) =>
  ms
    ? new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "";

const RESPOSTAS_PRONTAS = [
  "Olá! Já estou vendo isso para você.",
  "Resolvido. Pode testar de novo e me avise se continuar.",
  "Pode me mandar um print da tela para eu entender melhor?",
];

/** Atendimento: conversas que o assistente passou para a equipe. Responda por aqui. */
export function AbaSuporte({ onMudou }: { onMudou?: (abertas: number) => void }) {
  const [lista, setLista] = useState<Conversa[] | null>(null);
  const [filtro, setFiltro] = useState<"aberto" | "todas">("aberto");
  const [busca, setBusca] = useState("");
  const [atual, setAtual] = useState<Conversa | null>(null);
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fimRef = useRef<HTMLDivElement>(null);

  const carregarLista = useCallback(async () => {
    try {
      const d = await api("GET");
      const c = d.conversas ?? [];
      setLista(c);
      onMudou?.(c.filter((x) => x.status === "aberto").length);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
      setLista([]);
    }
  }, [onMudou]);

  useEffect(() => {
    carregarLista();
    const t = setInterval(carregarLista, 30_000);
    return () => clearInterval(t);
  }, [carregarLista]);

  async function abrir(c: Conversa) {
    setAtual(c);
    setMsgs([]);
    setErro(null);
    try {
      const d = await api("GET", `?uid=${encodeURIComponent(c.uid)}`);
      setMsgs(d.mensagens ?? []);
      carregarLista();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    }
  }

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [msgs]);

  async function responder() {
    if (!atual || !texto.trim()) return;
    setOcupado(true);
    setErro(null);
    try {
      const d = await api("POST", "", { uid: atual.uid, texto });
      setMsgs(d.mensagens ?? []);
      setTexto("");
      carregarLista();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setOcupado(false);
    }
  }

  async function resolver() {
    if (!atual) return;
    setOcupado(true);
    try {
      await api("POST", "", { uid: atual.uid, resolver: true });
      setAtual(null);
      carregarLista();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setOcupado(false);
    }
  }

  if (atual) {
    return (
      <div className="surface overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/[0.08] p-4">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setAtual(null)} aria-label="Voltar">
              <ArrowLeft className="size-4" />
            </Button>
            <div className="min-w-0">
              <p className="truncate font-medium">{atual.nome}</p>
              <p className="truncate text-xs text-muted-foreground">
                {atual.tipoConta === "motorista" ? "Motorista" : "Empresa"} · {atual.email}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={resolver} disabled={ocupado}>
            <Check className="size-4" /> Marcar como resolvido
          </Button>
        </div>

        <div className="max-h-[55vh] space-y-3 overflow-y-auto p-4">
          {msgs.length === 0 && (
            <div aria-hidden className="space-y-3">
              <div className="esqueleto h-10 w-56 rounded-2xl" />
              <div className="flex justify-end"><div className="esqueleto h-10 w-44 rounded-2xl" /></div>
              <div className="esqueleto h-10 w-64 max-w-full rounded-2xl" />
            </div>
          )}
          {msgs.map((m) => (
            <div key={m.id} className={cn("flex", m.autor === "admin" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm",
                  m.autor === "admin"
                    ? "rounded-br-md bg-carbon-900 text-white"
                    : m.autor === "assistente"
                      ? "rounded-bl-md border border-dashed border-foreground/15 text-muted-foreground"
                      : "rounded-bl-md bg-secondary",
                )}
              >
                {m.autor === "assistente" && <p className="mb-1 text-[11px] font-medium">Conversa com o assistente</p>}
                {m.texto}
                <p className={cn("mt-1 font-mono text-[10px]", m.autor === "admin" ? "text-white/50" : "text-muted-foreground")}>
                  {quando(m.em)}
                </p>
              </div>
            </div>
          ))}
          <div ref={fimRef} />
        </div>

        <div className="border-t border-foreground/[0.08] p-4">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {RESPOSTAS_PRONTAS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setTexto(r)}
                className="rounded-full border border-foreground/[0.12] px-2.5 py-1 text-xs hover:bg-secondary"
              >
                {r}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={3}
              maxLength={4000}
              placeholder="Escreva a resposta. A pessoa recebe um aviso no celular."
              className="flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button variant="primary" size="md" onClick={responder} disabled={ocupado || !texto.trim()}>
              {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Responder
            </Button>
          </div>
          {erro && <p className="mt-2 text-sm text-destructive">{erro}</p>}
        </div>
      </div>
    );
  }

  const filtradas = (lista ?? []).filter(
    (c) => (filtro === "todas" || c.status !== "resolvido") && combina(busca, c.nome, c.email, c.ultimaMensagem),
  );

  return (
    <div className="space-y-3">
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Nome, e-mail ou mensagem"
        filtros={[
          { id: "aberto", rotulo: "Em aberto", qtd: (lista ?? []).filter((c) => c.status !== "resolvido").length },
          { id: "todas", rotulo: "Todas", qtd: (lista ?? []).length },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtradas.length}
      />
      {lista === null ? (
        <EsqueletoLinhas quantidade={4} />
      ) : filtradas.length === 0 ? (
        <Vazio>{filtro === "aberto" ? "Ninguém esperando resposta." : "Nenhuma conversa de suporte ainda."}</Vazio>
      ) : (
        filtradas.map((c) => (
          <button
            key={c.uid}
            type="button"
            onClick={() => abrir(c)}
            className="surface flex w-full items-start justify-between gap-3 rounded-2xl p-4 text-left transition-colors hover:bg-secondary/40"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{c.nome}</span>
                <Badge variant="outline">{c.tipoConta === "motorista" ? "Motorista" : "Empresa"}</Badge>
                {c.status === "aberto" && <Badge variant="lime">Esperando resposta</Badge>}
                {c.status === "respondido" && <Badge variant="outline">Respondido</Badge>}
                {c.status === "resolvido" && <Badge variant="outline">Resolvido</Badge>}
              </div>
              <p className="mt-1 truncate text-sm text-muted-foreground">{c.ultimaMensagem}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-xs text-muted-foreground">{quando(c.atualizadoEm)}</p>
              {c.naoLidas > 0 && (
                <span className="mt-1 inline-flex rounded-full bg-[#f2b134] px-1.5 font-mono text-[10px] font-semibold leading-4 text-carbon-900">
                  {c.naoLidas}
                </span>
              )}
            </div>
          </button>
        ))
      )}
      {erro && <p className="text-sm text-destructive">{erro}</p>}
    </div>
  );
}
