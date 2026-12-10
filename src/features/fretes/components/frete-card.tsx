"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, ChevronDown, Clock, Route, Sparkles, Star, Truck, Weight, XCircle } from "lucide-react";
import { ROTULO_VEICULO } from "@/config/disponibilidade";
import { formatDateBR } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { SeloProfissional } from "@/components/shared/selo-profissional";
import { emDestaque } from "@/lib/fretes/destaque";
import { Timestamp } from "firebase/firestore";
import type { FreteDoc, Urgencia } from "@/types";
import { LinhaFreteLiquido } from "@/features/tributos/linha-frete-liquido";
import { LinhaValeAPena } from "@/features/custos/linha-vale-a-pena";
import { EntendaImposto } from "@/features/tributos/entenda-imposto-dialog";
import { ValorAnimado } from "@/components/shared/valor-animado";

const URGENCIA: Record<Urgencia, { label: string; ponto: string | null }> = {
  normal: { label: "Normal", ponto: null },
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

function Etiqueta({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs text-muted-foreground">
      {children}
    </span>
  );
}

/**
 * Card de frete compacto, no formato de uma ordem de carga:
 * tira fina com o numero, rota e valor lado a lado, etiquetas da carga,
 * picote e o canhoto com o imposto e as acoes.
 * Frete em destaque (Premium) ganha borda dourada e um brilho que passa.
 */
export function FreteCard({
  frete,
  acao,
  pagador,
  profissional,
  mostrarLucro = false,
}: {
  frete: FreteDoc;
  acao?: ReactNode;
  /** Empresa com Selo Profissional valendo. */
  profissional?: boolean;
  /** Nota do cliente como pagador (avaliada pelos motoristas). */
  pagador?: { nota: number; total: number } | null;
  /** Mostra o "Vale a pena?" (para motoristas Premium). */
  mostrarLucro?: boolean;
}) {
  const [verObs, setVerObs] = useState(false);

  const ativo = frete.status === "ativo";
  const finalizado = frete.status === "finalizado";
  const cancelado = frete.status === "cancelado";
  const destaque = ativo && emDestaque(frete);
  const urg = URGENCIA[frete.urgencia] ?? URGENCIA.normal;

  return (
    <article
      className={cn(
        "surface relative flex flex-col overflow-hidden rounded-2xl",
        ativo ? "surface-hover" : "opacity-75 transition-opacity hover:opacity-100",
        destaque && "premium-borda premium-brilho",
      )}
    >
      {/* Tira da ordem */}
      <div className="flex items-center justify-between gap-3 bg-carbon-900 px-4 py-2 text-white">
        <span className="font-mono text-[11px] text-white/55">
          Ordem <span className="tabular text-white/85">{numeroOrdem(frete.id)}</span>
        </span>
        {finalizado ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4cc488]">
            <CheckCircle2 className="size-3" /> Finalizado
          </span>
        ) : cancelado ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-300">
            <XCircle className="size-3" /> Cancelado
          </span>
        ) : destaque ? (
          <span className="selo-premium inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
            <Sparkles className="size-3" /> Destaque
          </span>
        ) : null}
      </div>

      <div className="px-4 pb-3 pt-3.5">
        {/* Rota e valor lado a lado */}
        <div className="flex items-start justify-between gap-3">
          <div className="grid min-w-0 grid-cols-[10px_1fr] items-center gap-x-2 gap-y-1">
            <span className="size-2 rounded-full border-[1.5px] border-carbon-400" />
            <p className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-[15px] font-medium leading-tight">
                {frete.cidadeOrigem}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{frete.estadoOrigem}</span>
            </p>
            <span className={cn("size-2 rounded-full", ativo ? "bg-trajetto" : "bg-carbon-300")} />
            <p className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-[15px] font-medium leading-tight">
                {frete.cidadeDestino}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{frete.estadoDestino}</span>
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p
              className={cn(
                "tabular font-display text-xl font-medium leading-tight tracking-tight",
                frete.valorACombinar ? "text-foreground/70" : "text-trajetto",
              )}
            >
              {frete.valorACombinar ? "A combinar" : <ValorAnimado valor={frete.valorFrete} />}
            </p>
            <p className="max-w-[9rem] truncate text-[11px] text-muted-foreground">
              por {frete.clienteNome}
            </p>
            {profissional && (
              <span className="mt-0.5 flex justify-end">
                <SeloProfissional className="px-1 py-0 text-[10px]" />
              </span>
            )}
            {pagador && pagador.total > 0 && (
              <p
                className={cn(
                  "mt-0.5 inline-flex items-center gap-1 rounded px-1 text-[10px] font-medium",
                  pagador.nota >= 4.5 && pagador.total >= 2
                    ? "bg-[#15803d]/10 text-[#15803d]"
                    : "text-muted-foreground",
                )}
                title={`${pagador.total} ${pagador.total === 1 ? "avaliação" : "avaliações"} de motoristas`}
              >
                <Star className="size-2.5 fill-current" />
                <span className="tabular font-mono">{pagador.nota.toFixed(1).replace(".", ",")}</span>
                {pagador.nota >= 4.5 && pagador.total >= 2 ? "bom pagador" : `${pagador.total} aval.`}
              </p>
            )}
          </div>
        </div>

        <p className="mt-2.5 line-clamp-1 text-sm text-muted-foreground" title={frete.descricaoCarga}>
          {frete.descricaoCarga}
        </p>

        {/* Etiquetas da carga */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <Etiqueta>
            <Weight className="size-3" />
            <span className="tabular font-mono">{frete.pesoKg.toLocaleString("pt-BR")} kg</span>
          </Etiqueta>
          {!!frete.veiculos?.length && (
            <Etiqueta>
              <Truck className="size-3" />
              {frete.veiculos.map((v) => ROTULO_VEICULO[v] ?? v).join(" ou ")}
            </Etiqueta>
          )}
          <Etiqueta>
            <Calendar className="size-3" />
            <span className="tabular font-mono">{dataColetaTexto(frete.dataColeta)}</span>
          </Etiqueta>
          <Etiqueta>
            {urg.ponto ? (
              <span className={cn("size-1.5 rounded-full", urg.ponto)} />
            ) : (
              <Clock className="size-3" />
            )}
            {urg.label}
          </Etiqueta>
        </div>

        {frete.observacoes && (
          <div className="mt-2.5">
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

      {/* Canhoto: imposto e ações */}
      <div className="mt-auto space-y-2.5 px-4 pb-4 pt-3">
        {mostrarLucro && ativo && <LinhaValeAPena frete={frete} />}
        {!frete.valorACombinar && <LinhaFreteLiquido valor={frete.valorFrete} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col items-start gap-1.5">
            <Link
              href={`/custo-viagem?de=${encodeURIComponent(`${frete.estadoOrigem}|${frete.cidadeOrigem}`)}&para=${encodeURIComponent(`${frete.estadoDestino}|${frete.cidadeDestino}`)}${frete.valorACombinar ? "" : `&valor=${frete.valorFrete}`}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-trajetto underline-offset-4 hover:underline"
            >
              <Route className="size-3.5" /> Custo da viagem e piso ANTT
            </Link>
            <EntendaImposto valor={frete.valorACombinar ? undefined : frete.valorFrete} />
          </div>
          {acao && <div className="ml-auto min-w-0 max-w-full">{acao}</div>}
        </div>
      </div>
    </article>
  );
}
