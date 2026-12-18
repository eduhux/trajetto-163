"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Loader2, Search, Star, X } from "lucide-react";
import { SeloVerificado } from "@/components/shared/selo-verificado";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { EstrelasInput } from "@/components/shared/estrelas";
import { cn } from "@/lib/utils";
import {
  buscarCandidatosMotorista,
  buscarMotoristas,
  finalizarFrete,
  marcarConcluido,
} from "@/features/avaliacoes/services/avaliacao-service";
import type { FreteDoc } from "@/types";

/** Motorista que pode ser escolhido: quem negociou pelo site ou alguém achado na busca. */
interface Opcao {
  uid: string;
  nome: string;
  detalhe: string;
  verificado: boolean;
  nota: number;
  avaliacoes: number;
  negociou: boolean;
}

const VEICULO: Record<string, string> = {
  carreta: "Carreta",
  caminhao_truck: "Truck",
  caminhao_toco: "Toco",
  caminhao_3_4: "3/4",
  van: "Van",
  utilitario: "Utilitário",
  carro: "Carro",
  moto: "Moto",
};

/**
 * Finalizar frete: a empresa escolhe quem fez a viagem (entre quem negociou
 * ou buscando qualquer motorista cadastrado pelo nome, telefone ou placa),
 * dá uma nota se quiser e pronto.
 */
export function BotaoConcluirFrete({ frete, onConcluido }: { frete: FreteDoc; onConcluido: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [candidatos, setCandidatos] = useState<Opcao[] | null>(null);
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<Opcao[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [escolhido, setEscolhido] = useState<Opcao | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronto, setPronto] = useState<{ pendente: boolean } | null>(null);
  const ultimaBusca = useRef(0);

  async function abrir() {
    setAberto(true);
    setErro(null);
    setCandidatos(null);
    setBusca("");
    setAchados(null);
    setEscolhido(null);
    setNota(0);
    setComentario("");
    setPronto(null);
    try {
      const lista = await buscarCandidatosMotorista(frete.id);
      setCandidatos(
        lista
          .filter((c) => c.ehMotorista)
          .map((c) => ({
            uid: c.uid,
            nome: c.nome,
            detalhe: "Negociou este frete com você",
            verificado: c.verificado,
            nota: c.avaliacaoMedia,
            avaliacoes: c.totalAvaliacoes,
            negociou: true,
          })),
      );
    } catch {
      setCandidatos([]);
    }
  }

  // Busca com uma pequena espera enquanto a pessoa digita.
  useEffect(() => {
    const q = busca.trim();
    if (q.length < 3) {
      setAchados(null);
      return;
    }
    const id = ++ultimaBusca.current;
    setBuscando(true);
    const t = setTimeout(async () => {
      try {
        const lista = await buscarMotoristas(q);
        if (id !== ultimaBusca.current) return;
        const jaNegociaram = new Set((candidatos ?? []).map((c) => c.uid));
        setAchados(
          lista.map((m) => ({
            uid: m.uid,
            nome: m.nome,
            detalhe: [m.cidade && `${m.cidade}/${m.estado}`, VEICULO[m.veiculo] ?? m.veiculo, m.placa].filter(Boolean).join(" · "),
            verificado: m.verificado,
            nota: m.nota,
            avaliacoes: m.avaliacoes,
            negociou: jaNegociaram.has(m.uid),
          })),
        );
      } catch (e) {
        if (id === ultimaBusca.current) setErro(e instanceof Error ? e.message : "Falha na busca.");
      } finally {
        if (id === ultimaBusca.current) setBuscando(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [busca, candidatos]);

  async function finalizar() {
    if (!escolhido || enviando) return;
    setErro(null);
    setEnviando(true);
    try {
      const r = await finalizarFrete({
        freteId: frete.id,
        motoristaUid: escolhido.uid,
        nota: nota || null,
        comentario,
      });
      setPronto({ pendente: r.pendenteConfirmacao });
      onConcluido();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao finalizar.");
    } finally {
      setEnviando(false);
    }
  }

  async function semMotorista() {
    if (enviando) return;
    setErro(null);
    setEnviando(true);
    try {
      await marcarConcluido(frete.id);
      setAberto(false);
      onConcluido();
    } catch {
      setErro("Não foi possível concluir.");
    } finally {
      setEnviando(false);
    }
  }

  function Linha({ o }: { o: Opcao }) {
    const ativo = escolhido?.uid === o.uid;
    return (
      <button
        type="button"
        onClick={() => setEscolhido(o)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
          ativo ? "border-trajetto bg-trajetto/10" : "border-border hover:bg-secondary/50",
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-trajetto/10 font-medium text-trajetto">
          {o.nome.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="truncate">{o.nome}</span>
            {o.verificado && <SeloVerificado />}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{o.detalhe}</span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {o.avaliacoes > 0 ? (
            <span className="inline-flex items-center gap-0.5">
              <Star className="size-3 fill-current text-[#e8a317]" />
              {o.nota.toFixed(1).replace(".", ",")}
            </span>
          ) : (
            "novo"
          )}
        </span>
        {ativo && <CheckCircle2 className="size-5 shrink-0 text-trajetto" />}
      </button>
    );
  }

  return (
    <>
      <Button variant="primary" size="sm" onClick={abrir}>
        <CheckCircle2 className="size-4" /> Finalizar frete
      </Button>

      <Dialog open={aberto} onOpenChange={(o) => !enviando && setAberto(o)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {pronto ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto size-12 text-trajetto" />
              <DialogTitle className="mt-3 font-display text-xl font-medium">Frete finalizado</DialogTitle>
              <DialogDescription className="mt-2 text-sm text-muted-foreground">
                {pronto.pendente
                  ? `Mandamos um aviso para ${escolhido?.nome}. Assim que ele confirmar, a viagem${nota ? " e a sua nota" : ""} entram no perfil dele.`
                  : `O frete foi registrado no histórico de ${escolhido?.nome}${nota ? " com a sua nota" : ""}.`}
              </DialogDescription>
              <Button variant="primary" size="md" className="mt-6" onClick={() => setAberto(false)}>
                Fechar
              </Button>
            </div>
          ) : (
            <>
              <DialogTitle className="font-display text-lg font-medium">Finalizar frete</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-muted-foreground">
                {frete.cidadeOrigem}/{frete.estadoOrigem} → {frete.cidadeDestino}/{frete.estadoDestino}. Escolha o motorista
                que fez a viagem.
              </DialogDescription>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rodovia-400/30 bg-rodovia-400/10 p-3 text-sm text-rodovia-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  Finalize <strong className="font-semibold">só depois que a carga foi entregue</strong>. O frete sai do ar.
                </span>
              </div>

              {candidatos === null ? (
                <div className="flex justify-center py-6 text-muted-foreground">
                  <Loader2 className="size-5 animate-spin" />
                </div>
              ) : (
                candidatos.length > 0 && (
                  <div className="mt-5">
                    <p className="mb-2 text-sm font-medium">Quem negociou com você</p>
                    <div className="space-y-2">
                      {candidatos.map((o) => (
                        <Linha key={o.uid} o={o} />
                      ))}
                    </div>
                  </div>
                )
              )}

              <div className="mt-5">
                <p className="mb-2 text-sm font-medium">
                  {candidatos?.length ? "Ou busque outro motorista cadastrado" : "Busque o motorista cadastrado"}
                </p>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Nome, telefone ou placa"
                    className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-9 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-trajetto"
                  />
                  {buscando ? (
                    <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  ) : (
                    busca && (
                      <button
                        type="button"
                        onClick={() => setBusca("")}
                        aria-label="Limpar busca"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        <X className="size-4" />
                      </button>
                    )
                  )}
                </div>
                {achados && (
                  <div className="mt-2 space-y-2">
                    {achados.length === 0 ? (
                      <p className="py-3 text-center text-sm text-muted-foreground">
                        Nenhum motorista encontrado. Confira o nome ou tente pelo telefone ou placa.
                      </p>
                    ) : (
                      achados.map((o) => <Linha key={o.uid} o={o} />)
                    )}
                  </div>
                )}
              </div>

              {escolhido && (
                <div className="mt-5 rounded-xl border border-border p-4">
                  <p className="text-sm font-medium">
                    Nota para {escolhido.nome} <span className="font-normal text-muted-foreground">(opcional)</span>
                  </p>
                  <div className="mt-2">
                    <EstrelasInput valor={nota} onChange={setNota} />
                  </div>
                  {nota > 0 && (
                    <textarea
                      value={comentario}
                      onChange={(e) => setComentario(e.target.value)}
                      rows={2}
                      maxLength={400}
                      placeholder="Como foi o serviço? (opcional)"
                      className="mt-3 w-full resize-none rounded-lg border border-border bg-background p-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-trajetto"
                    />
                  )}
                  {!escolhido.negociou && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Ele não negociou este frete pelo site, então vai receber um aviso para confirmar. A viagem
                      {nota ? " e a nota entram" : " entra"} no perfil dele depois da confirmação.
                    </p>
                  )}
                </div>
              )}

              {erro && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{erro}</span>
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={semMotorista}
                  disabled={enviando}
                  className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Finalizar sem informar o motorista
                </button>
                <Button variant="primary" size="md" onClick={finalizar} disabled={enviando || !escolhido}>
                  {enviando && <Loader2 className="animate-spin" />}
                  {nota ? "Finalizar e avaliar" : "Finalizar frete"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
