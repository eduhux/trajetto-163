import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EstadoVazio({
  icone: Icone,
  titulo,
  descricao,
  acao,
}: {
  icone: LucideIcon;
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
}) {
  return (
    <div className="surface mt-8 flex flex-col items-center gap-4 rounded-2xl px-6 py-16 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-xl border border-foreground/[0.08] bg-secondary text-muted-foreground">
        <Icone className="relative size-7" />
      </span>
      <div className="space-y-1.5">
        <h3 className="font-display text-lg font-semibold text-foreground">{titulo}</h3>
        {descricao && (
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">{descricao}</p>
        )}
      </div>
      {acao}
    </div>
  );
}
