import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
 * Números da conta em cartões claros, no mesmo padrão do painel admin:
 * rótulo, número grande e uma linha de apoio. O cartão inteiro é um atalho.
 */
export function PainelDeBordo({ indicadores }: { indicadores: Indicador[] }) {
  return (
    <section
      aria-label="Resumo da conta"
      className="grid gap-2 sm:gap-4"
      style={{ gridTemplateColumns: `repeat(${indicadores.length}, minmax(0, 1fr))` }}
    >
      {indicadores.map((i) => {
        const conteudo = (
          <>
            <span className="flex items-start justify-between gap-2 text-[11px] leading-snug text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5">
                {i.aoVivo && (
                  <span className="relative flex size-1.5 shrink-0">
                    <span className="absolute inset-0 animate-ping rounded-full bg-trajetto opacity-60 motion-reduce:hidden" />
                    <span className="relative size-1.5 rounded-full bg-trajetto" />
                  </span>
                )}
                {i.rotulo}
              </span>
              {i.href && (
                <ArrowUpRight className="hidden size-4 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-foreground sm:block" />
              )}
            </span>
            <span className="tabular mt-3 truncate font-mono text-[1.6rem] font-medium leading-none tracking-tight text-foreground sm:text-[2rem]">
              {i.valor}
            </span>
            <span
              className={cn(
                "mt-3 min-h-4 truncate text-[11px] text-muted-foreground sm:text-xs",
                !i.sub && "hidden sm:block",
              )}
            >
              {i.sub ?? i.acao}
            </span>
          </>
        );
        const classe =
          "group flex min-w-0 flex-col rounded-2xl border border-foreground/[0.08] bg-card p-3 text-left shadow-[0_1px_2px_rgba(22,26,23,0.04)] sm:p-5";
        return i.href ? (
          <Link
            key={i.rotulo}
            href={i.href}
            className={cn(
              classe,
              "transition-all hover:-translate-y-px hover:border-foreground/15 hover:shadow-[0_14px_28px_-20px_rgba(22,26,23,0.45)]",
            )}
          >
            {conteudo}
          </Link>
        ) : (
          <div key={i.rotulo} className={classe}>
            {conteudo}
          </div>
        );
      })}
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
