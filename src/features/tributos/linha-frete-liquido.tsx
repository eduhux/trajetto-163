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
        className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <Lock className="size-3" /> Quanto sobra depois da CBS e do IBS
      </Link>
    );
  }

  if (regime !== "regular") {
    return (
      <Link href={href} className="mt-2 block text-xs text-muted-foreground hover:text-foreground">
        Sem CBS e IBS por fora no seu regime
      </Link>
    );
  }

  const r = calcularFrete({ modo: "recebo", valor, ano: ANO_PADRAO, regime });
  return (
    <Link
      href={href}
      className="mt-2 block text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      Líquido em {ANO_PADRAO}{" "}
      <span className="tabular font-mono text-foreground">{formatCurrencyBRL(r.liquido)}</span>
      <span className="text-muted-foreground/70"> · CBS e IBS {formatCurrencyBRL(r.impostos)}</span>
    </Link>
  );
}
