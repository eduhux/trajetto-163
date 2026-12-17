"use client";

import Link from "next/link";
import { ChevronRight, TrafficCone } from "lucide-react";
import { cn } from "@/lib/utils";
import { useResumoRodovias } from "./use-resumo-rodovias";

/** Faixa de destaque com os bloqueios de agora. Some quando não há nenhum. */
export function FaixaRodovias({ uf, className }: { uf?: string | null; className?: string }) {
  const r = useResumoRodovias();
  if (!r || r.bloqueios === 0) return null;
  const doEstado = uf ? (r.porUf[uf] ?? 0) : 0;
  const principais = Object.entries(r.porUf)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  return (
    <Link
      href={doEstado ? `/rodovias?uf=${uf}` : "/rodovias"}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border border-red-600/20 bg-red-600/[0.06] px-4 py-3 text-sm transition-colors hover:bg-red-600/10",
        className,
      )}
    >
      <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
        <TrafficCone className="size-4.5" />
        <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-ping rounded-full bg-red-500" />
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-red-500 ring-2 ring-background" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">
          {doEstado
            ? `${doEstado} ${doEstado === 1 ? "bloqueio" : "bloqueios"} nas rodovias de ${uf} agora`
            : `${r.bloqueios} ${r.bloqueios === 1 ? "bloqueio" : "bloqueios"} nas rodovias agora`}
        </span>
        <span className="block truncate text-muted-foreground">
          {principais.map(([e, n]) => `${e} ${n}`).join(" · ")}
          {r.alertasDefesaCivil ? ` · ${r.alertasDefesaCivil} alertas da Defesa Civil` : ""} · interdições, pare e siga e desvios
        </span>
      </span>
      <span className="hidden shrink-0 items-center gap-1 font-semibold text-red-700 sm:inline-flex">
        Ver alertas <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
      <ChevronRight className="size-5 shrink-0 text-red-700 sm:hidden" />
    </Link>
  );
}

/** Contador vermelho para colocar ao lado do link "Rodovias" nos menus. */
export function ContadorRodovias({ className }: { className?: string }) {
  const r = useResumoRodovias();
  if (!r || r.bloqueios === 0) return null;
  return (
    <span
      className={cn(
        "flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-semibold text-white",
        className,
      )}
    >
      {r.bloqueios > 99 ? "99+" : r.bloqueios}
    </span>
  );
}
