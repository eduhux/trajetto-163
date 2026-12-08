import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Indicador {
  rotulo: string;
  valor: string;
  /** Linha pequena embaixo do número (ex.: "12 avaliações"). */
  sub?: string;
  /** Atalho do indicador (ex.: ver os fretes ativos). */
  href?: string;
  acao?: string;
  /** Ponto verde pulsando: algo acontecendo agora. */
  aoVivo?: boolean;
}

/**
 * Painel de bordo: os números da conta numa faixa só, como o painel de
 * instrumentos de um caminhão. Um bloco escuro, divisórias finas e nada de
 * ícone decorativo.
 */
export function PainelDeBordo({ indicadores }: { indicadores: Indicador[] }) {
  return (
    <section
      aria-label="Resumo da conta"
      className="faixa-grafite overflow-hidden rounded-2xl bg-carbon-900 text-white shadow-[0_24px_48px_-28px_rgba(22,26,23,0.7)]"
    >
      <div
        className="grid divide-x divide-white/10"
        style={{ gridTemplateColumns: `repeat(${indicadores.length}, minmax(0, 1fr))` }}
      >
        {indicadores.map((i) => (
          <div key={i.rotulo} className="flex min-w-0 flex-col px-3.5 py-4 sm:px-6 sm:py-5">
            <p className="flex items-center gap-1.5 text-[11px] leading-snug text-white/55 sm:text-xs">
              {i.aoVivo && (
                <span className="relative flex size-1.5 shrink-0">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#4cc488] opacity-60 motion-reduce:hidden" />
                  <span className="relative size-1.5 rounded-full bg-[#4cc488]" />
                </span>
              )}
              {i.rotulo}
            </p>
            <p className="tabular mt-auto pt-3 font-mono text-3xl font-medium leading-none tracking-tight sm:pt-4 sm:text-[2.6rem]">
              {i.valor}
            </p>
            {i.sub && <p className="mt-2 text-[11px] text-white/45 sm:text-xs">{i.sub}</p>}
            {i.href && i.acao && (
              <Link
                href={i.href}
                className="group mt-3 hidden items-center gap-1 self-start text-xs text-[#4cc488] transition-colors hover:text-white sm:inline-flex"
              >
                {i.acao}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Linha de dado da conta: rótulo à esquerda, valor à direita. */
export function LinhaDado({ rotulo, valor, className }: { rotulo: string; valor: string; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 py-2.5", className)}>
      <span className="text-sm text-muted-foreground">{rotulo}</span>
      <span className="truncate text-sm font-medium text-foreground">{valor}</span>
    </div>
  );
}
