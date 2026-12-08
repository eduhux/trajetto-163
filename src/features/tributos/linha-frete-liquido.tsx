"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { isPremium } from "@/config/planos";
import { ANO_PADRAO, type RegimeTributario } from "@/config/tributos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import { calcularFrete } from "@/lib/tributos/calculo";
import { formatCurrencyBRL } from "@/lib/utils";
import { lerRegimeSalvo } from "./regime-salvo";

/**
 * Linha do canhoto do frete:
 * Premium vê quanto sobra depois de CBS e IBS; os demais veem o convite.
 */
export function LinhaFreteLiquido({ valor }: { valor: number }) {
  const { perfil } = useAuth();
  const [regime, setRegime] = useState<RegimeTributario>("regular");

  useEffect(() => {
    setRegime(lerRegimeSalvo(perfil?.uid));
  }, [perfil?.uid]);

  if (!perfil || !(valor > 0)) return null;

  const premium = isPremium(planoEfetivo(perfil));
  const href = `/frete-liquido?valor=${Math.round(valor * 100) / 100}`;

  if (!premium) {
    return (
      <Link
        href={href}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-rodovia/35 bg-rodovia/10 px-3 py-2 text-xs font-medium text-[#8a5d05] transition-colors hover:bg-rodovia/20"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <Lock className="size-3.5 shrink-0" />
          <span className="truncate">Veja quanto sobra depois da CBS e do IBS</span>
        </span>
        <span className="shrink-0 rounded-md bg-rodovia-500 px-1.5 py-0.5 text-[11px] font-semibold text-white">
          Premium
        </span>
      </Link>
    );
  }

  if (regime !== "regular") {
    return (
      <Link
        href={href}
        className="block rounded-lg border border-trajetto/20 bg-trajetto/[0.07] px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-trajetto/[0.12]"
      >
        Sem CBS e IBS por fora no seu regime
      </Link>
    );
  }

  const r = calcularFrete({ modo: "recebo", valor, ano: ANO_PADRAO, regime });
  return (
    <Link
      href={href}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-trajetto/20 bg-trajetto/[0.07] px-3 py-2 transition-colors hover:bg-trajetto/[0.12]"
    >
      <span className="min-w-0">
        <span className="block text-[11px] text-muted-foreground">Líquido em {ANO_PADRAO}</span>
        <span className="tabular block font-mono text-sm font-semibold text-trajetto">
          {formatCurrencyBRL(r.liquido)}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[11px] text-muted-foreground">CBS e IBS</span>
        <span className="tabular block font-mono text-xs text-foreground/80">
          {formatCurrencyBRL(r.impostos)}
        </span>
      </span>
    </Link>
  );
}
