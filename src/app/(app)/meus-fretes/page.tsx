"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlusCircle, Inbox, Pencil, XCircle, Loader2, Crown, FileDown, Repeat, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EsqueletoGradeFretes } from "@/components/shared/esqueletos";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { FreteCard } from "@/features/fretes/components/frete-card";
import { BotaoConcluirFrete } from "@/features/avaliacoes/components/botao-concluir-frete";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { listarFretesDoUsuario, cancelarFrete } from "@/features/fretes/services/frete-service";
import { listarConversasDoUsuario } from "@/features/chat/services/chat-service";
import { RelatorioDialog } from "@/features/fretes/components/relatorio-dialog";
import { isPremium, nomePro } from "@/config/planos";
import { AcompanhamentoEntrega } from "@/features/entregas/acompanhamento";
import { InteressadosDialog } from "@/features/fretes/components/interessados-dialog";
import { BotaoImpulsionar } from "@/features/fretes/components/botao-impulsionar";
import { NumerosFrete } from "@/features/fretes/components/numeros-frete";
import type { FreteDoc } from "@/types";

export default function MeusFretesPage() {
  const { perfil } = useAuth();
  const router = useRouter();
  const [fretes, setFretes] = useState<FreteDoc[] | null>(null);
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [relatorio, setRelatorio] = useState(false);
  // Muda quando fecha ou desfaz com um motorista, para recarregar o acompanhamento.
  const [versao, setVersao] = useState(0);
  // Voltou do pagamento do impulso: avisa e recarrega quando o webhook já tiver rodado.
  const [voltouImpulso, setVoltouImpulso] = useState(false);
  // Acabou de publicar: oferece o impulso em destaque no topo.
  const [publicadoId, setPublicadoId] = useState<string | null>(null);
  useEffect(() => {
    setPublicadoId(new URLSearchParams(window.location.search).get("publicado"));
  }, []);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get("impulso")) return;
    setVoltouImpulso(true);
    const t = setTimeout(() => carregar(), 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [nomesMotorista, setNomesMotorista] = useState<Record<string, string>>({});
  const [carregandoRel, setCarregandoRel] = useState(false);

  // Resolve o nome do motorista (via conversa do chat) e abre o diálogo.
  async function abrirRelatorio() {
    setCarregandoRel(true);
    try {
      const finalizados = (fretes ?? []).filter((f) => f.status === "finalizado");
      const conversas = await listarConversasDoUsuario(perfil!.uid);
      const mapa: Record<string, string> = {};
      finalizados.forEach((f) => {
        if (!f.motoristaUid) return;
        const c = conversas.find(
          (cv) => cv.freteId === f.id && cv.participantes.includes(f.motoristaUid as string),
        );
        const nome = c?.metaParticipantes?.[f.motoristaUid]?.nome;
        if (nome) mapa[f.id] = nome;
      });
      setNomesMotorista(mapa);
    } catch {
      setNomesMotorista({});
    } finally {
      setCarregandoRel(false);
      setRelatorio(true);
    }
  }

  async function handleCancelar(id: string) {
    if (!window.confirm("Cancelar este frete? Ele sai do ar para os motoristas.")) return;
    setCancelando(id);
    try {
      await cancelarFrete(id);
      carregar();
    } catch {
      alert("Não foi possível cancelar o frete.");
    } finally {
      setCancelando(null);
    }
  }

  // Motorista não publica fretes — leva para "Fretes realizados".
  useEffect(() => {
    if (perfil?.tipoConta === "motorista") router.replace("/realizados");
  }, [perfil, router]);

  function carregar() {
    if (!perfil) return;
    listarFretesDoUsuario(perfil.uid)
      .then(setFretes)
      .catch(() => setFretes([]));
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil]);

  if (!perfil) return null;

  const usadosMes =
    fretes?.filter((f) => {
      const ms = (f.criadoEm as { toMillis?: () => number })?.toMillis?.() ?? 0;
      const d = new Date();
      return ms >= new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    }).length ?? 0;

  return (
    <main className="container py-10">
      <CabecalhoPagina
        titulo="Meus fretes"
        descricao="Gerencie suas cargas publicadas: edite, conclua ou cancele."
        acao={
          <div className="flex flex-wrap items-center gap-2">
            {(fretes?.some((f) => f.status === "finalizado") ?? false) && (
              <Button
                variant="outline"
                size="md"
                onClick={abrirRelatorio}
                disabled={carregandoRel}
              >
                {carregandoRel ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileDown className="size-4" />
                )}
                Baixar relatório
              </Button>
            )}
            <Button asChild variant="primary" size="md">
              <Link href="/publicar">
                <PlusCircle className="size-4" /> Novo frete
              </Link>
            </Button>
          </div>
        }
      >
        {isPremium(perfil.plano) ? (
          <div className="mt-4 inline-flex max-w-full items-center gap-3 rounded-2xl border border-[#e8a317]/50 bg-[#fff7e0] py-2.5 pl-2.5 pr-4 shadow-[0_1px_2px_rgba(120,80,0,0.08),0_10px_24px_-16px_rgba(201,138,12,0.6)]">
            <span className="selo-premium flex size-10 shrink-0 items-center justify-center rounded-xl">
              <Crown className="relative size-5" />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 text-[15px] font-semibold text-[#3b2800]">
                {nomePro(perfil.tipoConta)} ativo
                <span className="inline-flex items-center gap-1 rounded-full bg-[#15803d]/10 px-2 py-0.5 text-[11px] font-semibold text-[#15803d]">
                  <Sparkles className="size-3" /> Destaque ligado
                </span>
              </span>
              <span className="mt-0.5 block text-sm text-[#6b5320]">
                Seus fretes saem em destaque, no topo da busca e com selo dourado.
              </span>
            </span>
          </div>
        ) : (
          <p className="mt-3 text-xs text-muted-foreground">
            {usadosMes} {usadosMes === 1 ? "frete publicado" : "fretes publicados"} este mês. Publicar é grátis e sem
            limite.
          </p>
        )}
      </CabecalhoPagina>

      {voltouImpulso && (
        <div className="mt-6 rounded-xl border border-trajetto/30 bg-trajetto/10 p-4 text-sm">
          Pagamento enviado. O destaque liga assim que o Mercado Pago aprovar. No cartão costuma ser na hora; no boleto, até 2 dias úteis.
        </div>
      )}

      {(() => {
        const novo = publicadoId ? fretes?.find((f) => f.id === publicadoId) : undefined;
        if (!novo || novo.status !== "ativo" || novo.destaque || voltouImpulso) return null;
        return (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border-2 border-[#e8a317]/50 bg-[#e8a317]/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium">
                Frete publicado: {novo.cidadeOrigem} → {novo.cidadeDestino}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Quer fechar mais rápido? Impulsione e ele fica no topo da busca, com aviso urgente para os motoristas
                da rota.
              </p>
            </div>
            <div className="shrink-0">
              <BotaoImpulsionar frete={novo} grande />
            </div>
          </div>
        );
      })()}

      {fretes === null ? (
        <EsqueletoGradeFretes />
      ) : fretes.length === 0 ? (
        <EstadoVazio
          icone={Inbox}
          titulo="Nenhum frete publicado ainda"
          descricao="Publique sua primeira carga e os motoristas da rota recebem o aviso no celular."
          acao={
            <Button asChild variant="primary" size="md">
              <Link href="/publicar">
                <PlusCircle className="size-4" /> Publicar o primeiro
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="mt-8 grade-fretes grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {fretes.map((f) => (
            <FreteCard
              key={f.id}
              frete={f}
              acao={
                f.status === "ativo" ? (
                  <div className="w-full space-y-3">
                  <AcompanhamentoEntrega
                    key={`${f.id}-${versao}`}
                    alvo={{ freteId: f.id }}
                    souCliente
                    freteAtivo
                    semBorda
                  />
                  <NumerosFrete frete={f} />
                  <BotaoImpulsionar frete={f} />
                  <div className="flex flex-wrap items-center gap-2">
                    <InteressadosDialog
                      freteId={f.id}
                      total={f.contatosRecebidos ?? 0}
                      onMudou={() => setVersao((v) => v + 1)}
                    />
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/meus-fretes/${f.id}/editar`}>
                        <Pencil className="size-4" /> Editar
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      disabled={cancelando === f.id}
                      onClick={() => handleCancelar(f.id)}
                    >
                      {cancelando === f.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <XCircle className="size-4" />
                      )}
                      Cancelar
                    </Button>
                    <BotaoConcluirFrete frete={f} onConcluido={carregar} />
                  </div>
                  </div>
                ) : (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/publicar?copiar=${f.id}`}>
                      <Repeat className="size-4" /> Repetir
                    </Link>
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}

      <RelatorioDialog
        open={relatorio}
        onOpenChange={setRelatorio}
        fretes={(fretes ?? []).filter((f) => f.status === "finalizado")}
        papel="cliente"
        nomePessoa={perfil.nomeCompleto}
        nomesPorFrete={nomesMotorista}
      />
    </main>
  );
}
