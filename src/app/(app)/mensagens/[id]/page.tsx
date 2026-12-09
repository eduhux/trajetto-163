"use client";

import { SeloVerificado } from "@/components/shared/selo-verificado";
import { Denunciar } from "@/features/denuncias/denunciar";
import { AcompanhamentoEntrega } from "@/features/entregas/acompanhamento";
import {
  AVISO_EMAIL_NAO_CONFIRMADO,
  emailEstaConfirmado,
} from "@/features/auth/services/verificacao-email";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight, Loader2, Package, Paperclip, SendHorizonal, ShieldCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TelaCarregando } from "@/components/shared/loading";
import { formatCurrencyBRL } from "@/lib/utils";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { MensagemBolha } from "@/features/chat/components/mensagem-bolha";
import { Estrelas } from "@/components/shared/estrelas";
import { ReputacaoDialog } from "@/features/avaliacoes/components/reputacao-dialog";
import { AvaliarClienteDialog } from "@/features/avaliacoes/components/avaliar-cliente-dialog";
import { buscarFrete } from "@/features/fretes/services/frete-service";
import {
  buscarReputacao,
  type ReputacaoPayload,
} from "@/features/avaliacoes/services/reputacao-service";
import { AVISO_CONTATO, contemContato } from "@/lib/moderacao/contato";
import {
  buscarConversa,
  enviarAnexo,
  enviarMensagem,
  escutarMensagens,
  marcarLidas,
  uploadAnexo,
} from "@/features/chat/services/chat-service";
import type { ConversaDoc, MensagemDoc, FreteDoc } from "@/types";

export default function ConversaPage() {
  const router = useRouter();
  const params = useParams();
  const conversaId = String(params.id);
  const { perfil } = useAuth();

  const [conversa, setConversa] = useState<ConversaDoc | null>(null);
  const [naoAutorizado, setNaoAutorizado] = useState(false);
  const [mensagens, setMensagens] = useState<MensagemDoc[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [reputacao, setReputacao] = useState<ReputacaoPayload | null>(null);
  const [repCarregando, setRepCarregando] = useState(true);
  const [reputacaoAberta, setReputacaoAberta] = useState(false);
  const [frete, setFrete] = useState<FreteDoc | null>(null);
  const [avaliarAberto, setAvaliarAberto] = useState(false);
  const [clienteAvaliadoLocal, setClienteAvaliadoLocal] = useState(false);
  const [enviandoAnexo, setEnviandoAnexo] = useState(false);
  const fimRef = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);

  // Carrega a conversa, valida participante e zera nao lidas.
  useEffect(() => {
    if (!perfil) return;
    buscarConversa(conversaId).then((c) => {
      if (!c || !c.participantes.includes(perfil.uid)) {
        setNaoAutorizado(true);
        return;
      }
      setConversa(c);
      marcarLidas(conversaId, perfil.uid).catch(() => {});
    });
  }, [conversaId, perfil]);

  // Escuta mensagens em tempo real.
  useEffect(() => {
    if (!conversa) return;
    const unsub = escutarMensagens(conversaId, setMensagens);
    return () => unsub();
  }, [conversa, conversaId]);

  // Reputacao do outro participante — vem do servidor protegido.
  useEffect(() => {
    if (!conversa) return;
    setRepCarregando(true);
    buscarReputacao(conversaId)
      .then(setReputacao)
      .catch(() => setReputacao(null))
      .finally(() => setRepCarregando(false));
  }, [conversa, conversaId]);

  // Carrega o frete da conversa (para o motorista poder avaliar o cliente).
  useEffect(() => {
    if (!conversa?.freteId) return;
    buscarFrete(conversa.freteId)
      .then(setFrete)
      .catch(() => setFrete(null));
  }, [conversa]);

  // Rolagem automatica ao chegar mensagem nova.
  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensagens]);

  if (!perfil) return null;
  if (naoAutorizado) {
    return (
      <main className="container max-w-2xl py-16 text-center text-muted-foreground">
        <p>Conversa não encontrada ou você não participa dela.</p>
        <Button variant="outline" size="md" className="mt-4" onClick={() => router.push("/mensagens")}>
          Voltar para mensagens
        </Button>
      </main>
    );
  }
  if (!conversa) return <TelaCarregando texto="Abrindo conversa..." />;

  const outroUid = conversa.participantes.find((p) => p !== perfil.uid) ?? "";
  const nomeOutro = conversa.metaParticipantes?.[outroUid]?.nome ?? "Usuário";

  const podeAvaliarCliente =
    !!frete &&
    frete.status === "finalizado" &&
    frete.motoristaUid === perfil.uid &&
    !frete.clienteAvaliado &&
    !clienteAvaliadoLocal;

  async function enviar() {
    const limpo = texto.trim();
    if (!limpo || enviando) return;
    if (contemContato(limpo)) {
      setAviso(AVISO_CONTATO);
      return;
    }
    setAviso(null);
    setEnviando(true);
    setTexto("");
    try {
      if (!(await emailEstaConfirmado())) {
        setTexto(limpo);
        setAviso(AVISO_EMAIL_NAO_CONFIRMADO);
        return;
      }
      await enviarMensagem(conversaId, perfil!.uid, outroUid, limpo);
    } catch {
      setTexto(limpo); // devolve o texto se falhar
    } finally {
      setEnviando(false);
    }
  }

  async function aoEscolherArquivo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite reenviar o mesmo arquivo depois
    if (!file || enviandoAnexo) return;
    setAviso(null);
    setEnviandoAnexo(true);
    try {
      const anexo = await uploadAnexo(conversaId, file);
      await enviarAnexo(conversaId, perfil!.uid, outroUid, anexo);
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Falha ao enviar o arquivo.");
    } finally {
      setEnviandoAnexo(false);
    }
  }

  const souDono = !!frete && frete.clienteUid === perfil.uid;
  const temNota = !!reputacao && reputacao.totalAvaliacoes > 0;

  return (
    <div className="container flex h-[calc(100dvh-4rem)] max-w-3xl flex-col py-3 md:h-[calc(100dvh-4.5rem)] md:py-5">
      <div className="surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        {/* Cabecalho grafite: com quem e sobre qual frete */}
        <div className="faixa-grafite bg-carbon-900 text-white">
          <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
            <button
              onClick={() => router.push("/mensagens")}
              className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Voltar"
            >
              <ArrowLeft className="size-5" />
            </button>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#4cc488]/20 font-display text-lg font-medium text-[#4cc488]">
              {nomeOutro.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium">{nomeOutro}</p>
                {reputacao?.motorista?.verificado && (
                  <SeloVerificado className="bg-[#4cc488]/15 text-[#4cc488]" />
                )}
              </div>
              <button
                type="button"
                onClick={() => setReputacaoAberta(true)}
                className="mt-0.5 flex items-center gap-1.5 text-xs text-white/60 transition-colors hover:text-white"
              >
                <ShieldCheck className="size-3.5" />
                {temNota ? (
                  <>
                    <Estrelas valor={reputacao!.notaMedia} tamanho="size-3" />
                    <span>
                      {reputacao!.notaMedia.toFixed(1)} · {reputacao!.totalAvaliacoes}{" "}
                      {reputacao!.totalAvaliacoes === 1 ? "avaliação" : "avaliações"}
                    </span>
                  </>
                ) : (
                  <span>
                    Ver reputação {reputacao?.ehCarreteiro ? "do motorista" : "do cliente"}
                  </span>
                )}
              </button>
            </div>
            {outroUid && <Denunciar tipo="usuario" alvoId={outroUid} variante="claro" />}
          </div>

          {/* Frete desta conversa. Para o dono abre em "Meus fretes". */}
          {frete && (
            <button
              type="button"
              disabled={!souDono}
              onClick={() => souDono && router.push(`/meus-fretes/${frete.id}`)}
              className="flex w-full items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5 text-left transition-colors enabled:hover:bg-white/5 disabled:cursor-default"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Package className="size-4 shrink-0 text-[#4cc488]" />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-1.5 text-sm">
                    <span>{frete.cidadeOrigem}</span>
                    <span className="font-mono text-[11px] text-white/50">{frete.estadoOrigem}</span>
                    <ArrowRight className="size-3.5 shrink-0 text-white/50" />
                    <span>{frete.cidadeDestino}</span>
                    <span className="font-mono text-[11px] text-white/50">{frete.estadoDestino}</span>
                  </span>
                  <span className="block truncate text-xs text-white/50">{frete.descricaoCarga}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="tabular font-display text-base font-medium text-[#4cc488]">
                  {frete.valorACombinar ? "A combinar" : formatCurrencyBRL(frete.valorFrete)}
                </span>
                {souDono && <ChevronRight className="size-4 text-white/50" />}
              </span>
            </button>
          )}
        </div>

        {frete && (
          <AcompanhamentoEntrega
            conversaId={conversaId}
            souCliente={souDono}
            freteAtivo={frete.status === "ativo"}
          />
        )}

        {podeAvaliarCliente && (
          <div className="flex items-center justify-between gap-3 border-b border-rodovia/30 bg-rodovia/10 px-4 py-2.5">
            <span className="flex items-center gap-2.5 text-sm">
              <Star className="size-4 shrink-0 text-rodovia-500" />
              <span>
                Frete concluído. <span className="text-muted-foreground">Conte como foi atender {nomeOutro}.</span>
              </span>
            </span>
            <Button variant="primary" size="sm" onClick={() => setAvaliarAberto(true)}>
              Avaliar
            </Button>
          </div>
        )}

        {/* Mensagens */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#f5f3ee]">
          <div className="flex flex-col gap-2 px-3 py-4 sm:px-5">
            {mensagens.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Diga olá e combine os detalhes do frete.
              </p>
            )}
            {mensagens.map((m) => (
              <MensagemBolha key={m.id} mensagem={m} minha={m.autorUid === perfil.uid} />
            ))}
            <div ref={fimRef} />
          </div>
        </div>

        {/* Caixa de envio */}
        <div className="border-t border-foreground/10 bg-card px-3 py-3 sm:px-4">
          {aviso && (
            <p className="mb-2 rounded-lg border border-trajetto/30 bg-trajetto/10 px-3 py-2 text-xs text-trajetto">
              {aviso}
            </p>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={arquivoRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={aoEscolherArquivo}
            />
            <Button
              size="icon"
              variant="ghost"
              onClick={() => arquivoRef.current?.click()}
              disabled={enviandoAnexo}
              aria-label="Anexar foto ou documento"
              title="Anexar foto ou documento"
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              {enviandoAnexo ? <Loader2 className="animate-spin" /> : <Paperclip className="size-4" />}
            </Button>
            <Input
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                if (aviso) setAviso(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  enviar();
                }
              }}
              placeholder="Escreva uma mensagem..."
              autoComplete="off"
              className="rounded-full border-foreground/15 bg-[#f5f3ee] px-4"
            />
            <Button
              size="icon"
              onClick={enviar}
              disabled={enviando || !texto.trim()}
              aria-label="Enviar"
              className="shrink-0 rounded-full"
            >
              {enviando ? <Loader2 className="animate-spin" /> : <SendHorizonal className="size-4" />}
            </Button>
          </div>
        </div>
      </div>

      <ReputacaoDialog
        dados={reputacao}
        nome={nomeOutro}
        carregando={repCarregando}
        open={reputacaoAberta}
        onOpenChange={setReputacaoAberta}
      />

      {frete && (
        <AvaliarClienteDialog
          freteId={frete.id}
          clienteNome={nomeOutro}
          open={avaliarAberto}
          onOpenChange={setAvaliarAberto}
          onAvaliado={() => setClienteAvaliadoLocal(true)}
        />
      )}
    </div>
  );
}
