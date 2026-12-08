import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";

/** Cartao de numero do painel. O primeiro vem em grafite para puxar o olho. */
export function StatCard({
  icone: Icone,
  valor,
  rotulo,
  sub,
  destaque,
}: {
  icone: LucideIcon;
  valor: string;
  rotulo: string;
  sub?: string;
  destaque?: boolean;
}) {
  return (
    <div
      className={
        destaque
          ? "flex flex-col rounded-2xl bg-carbon-900 p-3.5 text-white shadow-[0_18px_40px_-18px_rgba(22,26,23,0.6)] sm:p-5"
          : "surface flex flex-col rounded-2xl p-3.5 sm:p-5"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <p className={destaque ? "text-xs leading-snug text-white/75 sm:text-sm" : "text-xs leading-snug text-muted-foreground sm:text-sm"}>{rotulo}</p>
        <Icone
          className={destaque ? "hidden size-[18px] shrink-0 text-[#4cc488] sm:block" : "hidden size-[18px] shrink-0 text-trajetto sm:block"}
          strokeWidth={1.75}
        />
      </div>
      <p className="tabular mt-auto pt-4 font-display text-4xl font-medium leading-none tracking-[-0.03em] sm:pt-6 sm:text-5xl">
        {valor}
      </p>
      {sub && (
        <p className={destaque ? "mt-2 text-xs text-white/55" : "mt-2 text-xs text-muted-foreground"}>
          {sub}
        </p>
      )}
    </div>
  );
}

/** Atalho do painel. O principal vem em verde cheio. */
export function AcaoCard({
  href,
  icone: Icone,
  titulo,
  descricao,
  principal,
}: {
  href: string;
  icone: LucideIcon;
  titulo: string;
  descricao: string;
  principal?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        principal
          ? "group flex items-center gap-4 rounded-2xl bg-trajetto p-5 text-white shadow-[0_14px_30px_-16px_rgba(11,107,58,0.7)] transition-colors hover:bg-trajetto-500"
          : "surface surface-hover group flex items-center gap-4 rounded-2xl p-5"
      }
    >
      <span
        className={
          principal
            ? "flex size-10 items-center justify-center rounded-lg bg-white/15 text-white"
            : "flex size-10 items-center justify-center rounded-lg bg-trajetto/10 text-trajetto"
        }
      >
        <Icone className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{titulo}</p>
        <p className={principal ? "text-sm text-white/80" : "text-sm text-muted-foreground"}>
          {descricao}
        </p>
      </div>
      <ArrowRight
        className={
          principal
            ? "size-5 shrink-0 text-white/80 transition-transform group-hover:translate-x-0.5"
            : "size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        }
      />
    </Link>
  );
}

