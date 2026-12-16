import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Indicador {
  rotulo: string;
  valor: string;
  /** Ícone do rótulo; também aparece grande e clarinho no fundo do cartão. */
  icone?: LucideIcon;
  /** Linha pequena embaixo do número (ex.: "12 avaliações"). */
  sub?: string;
  /** Comparação com o período anterior (ex.: "+3", "este mês"). */
  tendencia?: { valor: string; texto: string; positiva: boolean };
  /** Atalho do indicador (ex.: ver os fretes ativos). */
  href?: string;
  acao?: string;
  /** Ponto verde pulsando: algo acontecendo agora. */
  aoVivo?: boolean;
}

/**
 * Números da conta em cartões claros: ícone e rótulo no topo, número grande,
 * comparação embaixo e o ícone grande e clarinho no fundo. O cartão inteiro é um atalho.
 */
export function PainelDeBordo({ indicadores }: { indicadores: Indicador[] }) {
  return (
    <section
      aria-label="Resumo da conta"
      className={cn("grid gap-3 sm:gap-4", indicadores.length === 3 ? "sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4")}
    >
      {indicadores.map((i) => {
        const Icone = i.icone;
        const Seta = i.tendencia?.positiva === false ? TrendingDown : TrendingUp;
        const conteudo = (
          <>
            {Icone && (
              <Icone
                aria-hidden
                strokeWidth={1.5}
                className="pointer-events-none absolute -right-2 top-1/2 size-24 -translate-y-1/2 text-foreground/[0.06] transition-transform duration-300 group-hover:scale-105 sm:size-28"
              />
            )}
            <span className="relative flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                {Icone && <Icone className="size-[18px] shrink-0 text-foreground/80" />}
                <span className="truncate">{i.rotulo}</span>
                {i.aoVivo && (
                  <span className="relative flex size-2 shrink-0">
                    <span className="absolute inset-0 animate-ping rounded-full bg-trajetto opacity-60 motion-reduce:hidden" />
                    <span className="relative size-2 rounded-full bg-trajetto" />
                  </span>
                )}
              </span>
              {i.href && (
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
              )}
            </span>
            <span className="tabular relative mt-3 truncate font-display text-[2.4rem] font-semibold leading-none tracking-tight text-foreground sm:text-[2.75rem]">
              {i.valor}
            </span>
            <span className="relative mt-3 flex min-h-5 items-center gap-1.5 truncate text-sm text-muted-foreground">
              {i.tendencia ? (
                <>
                  <Seta
                    className={cn("size-4 shrink-0", i.tendencia.positiva ? "text-[#15803d]" : "text-red-600")}
                  />
                  <span
                    className={cn(
                      "tabular font-semibold",
                      i.tendencia.positiva ? "text-[#15803d]" : "text-red-600",
                    )}
                  >
                    {i.tendencia.valor}
                  </span>
                  <span className="truncate">{i.tendencia.texto}</span>
                </>
              ) : (
                <span className="truncate">{i.sub ?? i.acao}</span>
              )}
            </span>
          </>
        );
        const classe =
          "cartao-vidro group relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-5 text-left sm:p-6";
        return i.href ? (
          <Link
            key={i.rotulo}
            href={i.href}
            className={cn(classe, "transition-all hover:-translate-y-px hover:bg-white/70")}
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
