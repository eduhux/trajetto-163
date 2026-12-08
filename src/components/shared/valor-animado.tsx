"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { formatCurrencyBRL } from "@/lib/utils";

/** Valor em reais que conta de 0 até o total na primeira vez que aparece na tela. */
export function ValorAnimado({ valor }: { valor: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visivel = useInView(ref, { once: true, margin: "-40px" });
  const reduzir = useReducedMotion();
  const [atual, setAtual] = useState(reduzir ? valor : 0);

  useEffect(() => {
    if (!visivel || reduzir) {
      if (reduzir) setAtual(valor);
      return;
    }
    const c = animate(0, valor, {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setAtual(v),
    });
    return () => c.stop();
  }, [visivel, reduzir, valor]);

  return <span ref={ref}>{formatCurrencyBRL(Math.round(atual * 100) / 100)}</span>;
}
