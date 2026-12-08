"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { CheckCircle2, ChevronDown, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Timestamp } from "firebase/firestore";
import type { FreteDoc, Urgencia } from "@/types";
import { LinhaFreteLiquido } from "@/features/tributos/linha-frete-liquido";
import { EntendaImposto } from "@/features/tributos/entenda-imposto-dialog";

const URGENCIA: Record<Urgencia, { label: string; ponto: string | null }> = {
  normal: { label: "Coleta normal", ponto: null },
  urgente: { label: "Urgente", ponto: "bg-rodovia-400" },
  imediato: { label: "Imediato", ponto: "bg-destructive" },
};

function dataColetaTexto(v: FreteDoc["dataColeta"]): string {
  if (v instanceof Timestamp) return formatDateBR(v.toMillis());
  if (typeof v === "number") return formatDateBR(v);
  return "—";
}

/** Numero curto da ordem, derivado do id do documento */
function numeroOrdem(id: string): string {
  return id.slice(0, 6).toUpperCase();
}

/**
 * Card de frete no formato de uma ordem de carga:
 * cabecalho com o numero, a rota como um trecho de estrada,
 * picote e o canhoto com o valor.
 */
export function FreteCard({
  frete,
  acao,
}: {
  frete: FreteDoc;
  acao?: ReactNode;
}) {
  const [verObs, setVerObs] = useState(false);

  const ativo = frete.status === "ativo";
  const finalizado = frete.status === "finalizado";
  const cancelado = frete.status === "cancelado";
  const urg = URGENCIA[frete.urgencia];

  return (
    <article
      className={cn(
        "surface relative rounded-2xl",
        ativo ? "surface-hover" : "opacity-75 transition-opacity hover:opacity-100",
      )}
    >
      {/* Faixa grafite: numero da ordem e a rota */}
      <div className="rounded-t-[15px] bg-carbon-900 px-5 pb-5 pt-4 text-white">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs text-white/55">
            Ordem <span className="tabular text-white/85">{numeroOrdem(frete.id)}</span>
          </span>
          {finalizado ? (
            <Badge className="border-[#4cc488]/40 bg-[#4cc488]/15 text-[#4cc488]">
              <CheckCircle2 className="size-3" /> Finalizado
            </Badge>
          ) : cancelado ? (
            <Badge className="border-red-300/40 bg-red-400/15 text-red-300">
              <XCircle className="size-3" /> Cancelado
            </Badge>
          ) : frete.destaque ? (
            <Badge className="border-rodovia/40 bg-rodovia/20 text-rodovia-300">Destaque</Badge>
          ) : null}
        </div>

        {/* Rota: um trecho de estrada entre origem e destino */}
        <div className="mt-4 grid grid-cols-[12px_1fr] gap-x-3">
          <span className="mt-[7px] size-2.5 rounded-full border-2 border-white/60" />
          <p className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-lg font-medium leading-tight">{frete.cidadeOrigem}</span>
            <span className="font-mono text-xs text-white/55">{frete.estadoOrigem}</span>
          </p>
          <span className="mx-auto my-1 h-4 w-px border-l border-dashed border-white/30" />
          <span />
          <span className={cn("mt-[7px] size-2.5 rounded-full", ativo ? "bg-[#4cc488]" : "bg-white/50")} />
          <p className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-lg font-medium leading-tight">{frete.cidadeDestino}</span>
            <span className="font-mono text-xs text-white/55">{frete.estadoDestino}</span>
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-4">
        <p className="line-clamp-2 text-sm text-muted-foreground">{frete.descricaoCarga}</p>

        {/* Dados da carga */}
        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Peso</dt>
            <dd className="tabular mt-0.5 font-mono">{frete.pesoKg.toLocaleString("pt-BR")} kg</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Coleta</dt>
            <dd className="tabular mt-0.5 font-mono">{dataColetaTexto(frete.dataColeta)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Prazo</dt>
            <dd className="mt-0.5 flex items-center gap-1.5">
              {urg.ponto && <span className={cn("size-1.5 rounded-full", urg.ponto)} />}
              {urg.label}
            </dd>
          </div>
        </dl>

        {frete.observacoes && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setVerObs((v) => !v)}
              aria-expanded={verObs}
              className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {verObs ? "Ocultar observações" : "Ver observações"}
              <ChevronDown
                className={cn("size-3.5 transition-transform duration-200", verObs && "rotate-180")}
              />
            </button>
            {verObs && (
              <p className="mt-2 whitespace-pre-line rounded-lg bg-secondary p-3 text-sm text-muted-foreground">
                {frete.observacoes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Picote da ordem de carga */}
      <div className="picote mx-5" aria-hidden />

      {/* Canhoto: valor + acao */}
      <div className="flex flex-wrap items-end justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Valor do frete</p>
          <p
            className={cn(
              "tabular font-display text-3xl font-medium tracking-tight",
              frete.valorACombinar ? "text-foreground/70" : "text-trajetto",
            )}
          >
            {frete.valorACombinar ? "A combinar" : formatCurrencyBRL(frete.valorFrete)}
          </p>
          <p className="truncate text-xs text-muted-foreground">por {frete.clienteNome}</p>
        </div>
        {acao && <div className="shrink-0">{acao}</div>}
      </div>

      {/* Frete liquido: Premium ve o valor, os demais veem o convite */}
      <div className="-mt-2 space-y-2.5 px-5 pb-5">
        {!frete.valorACombinar && <LinhaFreteLiquido valor={frete.valorFrete} />}
        <EntendaImposto valor={frete.valorACombinar ? undefined : frete.valorFrete} />
      </div>
    </article>
  );
}
