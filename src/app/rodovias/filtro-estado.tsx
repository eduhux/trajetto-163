"use client";

import { useRouter } from "next/navigation";
import { ESTADOS, NOMES_ESTADOS } from "@/types";

/** Escolha do estado: troca o endereço (?uf=MS) para a página filtrar. */
export function FiltroEstado({ uf, contagem }: { uf: string | null; contagem: Record<string, number> }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Estado</span>
      <select
        value={uf ?? ""}
        onChange={(e) => router.push(e.target.value ? `/rodovias?uf=${e.target.value}` : "/rodovias")}
        className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
      >
        <option value="">Todo o Brasil</option>
        {ESTADOS.map((e) => (
          <option key={e} value={e}>
            {NOMES_ESTADOS[e]}
            {contagem[e] ? ` (${contagem[e]})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
