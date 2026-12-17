"use client";

import { useEffect, useState } from "react";

export interface ResumoRodovias {
  bloqueios: number;
  porUf: Record<string, number>;
  alertasDefesaCivil: number;
}

let cache: { em: number; dados: ResumoRodovias } | null = null;
let pedido: Promise<ResumoRodovias | null> | null = null;

/** Resumo do portal de rodovias, buscado uma vez e guardado por 5 minutos. */
export function useResumoRodovias() {
  const [dados, setDados] = useState<ResumoRodovias | null>(cache?.dados ?? null);
  useEffect(() => {
    if (cache && Date.now() - cache.em < 300_000) return;
    pedido ??= fetch("/api/rodovias/resumo")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .finally(() => setTimeout(() => (pedido = null), 1000));
    let vivo = true;
    pedido.then((d) => {
      if (d) cache = { em: Date.now(), dados: d };
      if (vivo && d) setDados(d);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return dados;
}
