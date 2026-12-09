"use client";

import Link from "next/link";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { isPremium } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import { eixosDoVeiculo, estimarViagem, kmEstimado } from "@/lib/rotas/estimativa";
import { formatCurrencyBRL, cn } from "@/lib/utils";
import type { FreteDoc } from "@/types";

/**
 * "Vale a pena?" no canhoto do frete (Premium): km aproximado, custo de
 * diesel e pedágio da ida, lucro e comparação com o piso da ANTT.
 * Usa o veículo do motorista para o número de eixos.
 */
export function LinhaValeAPena({ frete }: { frete: FreteDoc }) {
  const { perfil, motorista } = useAuth();
  if (!perfil || frete.valorACombinar || !(frete.valorFrete > 0)) return null;
  if (!isPremium(planoEfetivo(perfil))) return null;

  const km = kmEstimado(frete.estadoOrigem, frete.cidadeOrigem, frete.estadoDestino, frete.cidadeDestino);
  if (!km) return null;
  const eixos = eixosDoVeiculo(motorista?.tipoVeiculo);
  const e = estimarViagem(km, eixos, frete.valorFrete);
  const href = `/custo-viagem?de=${encodeURIComponent(`${frete.estadoOrigem}|${frete.cidadeOrigem}`)}&para=${encodeURIComponent(`${frete.estadoDestino}|${frete.cidadeDestino}`)}&valor=${frete.valorFrete}`;

  return (
    <Link
      href={href}
      className="block rounded-lg border border-foreground/[0.08] bg-background px-3 py-2 transition-colors hover:border-foreground/20"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">
          Vale a pena? <span className="font-mono">~{km.toLocaleString("pt-BR")} km</span>
        </span>
        <span
          className={cn(
            "rounded px-1.5 py-0.5 text-[10px] font-semibold",
            e.situacao === "abaixo" && "bg-[#f2b134]/20 text-[#8a5a06]",
            e.situacao === "justo" && "bg-foreground/[0.06] text-foreground/70",
            e.situacao === "bom" && "bg-[#15803d]/10 text-[#15803d]",
          )}
        >
          {e.situacao === "abaixo" ? "abaixo do piso ANTT" : e.situacao === "justo" ? "no piso ANTT" : "acima do piso ANTT"}
        </span>
      </span>
      <span className="mt-1 flex items-baseline justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          Diesel e pedágio <span className="tabular font-mono text-foreground/80">{formatCurrencyBRL(e.custo)}</span>
        </span>
        <span className="text-xs text-muted-foreground">
          Sobra{" "}
          <span
            className={cn(
              "tabular font-mono text-sm font-semibold",
              (e.lucro ?? 0) >= 0 ? "text-foreground" : "text-destructive",
            )}
          >
            {formatCurrencyBRL(e.lucro ?? 0)}
          </span>
        </span>
      </span>
    </Link>
  );
}
