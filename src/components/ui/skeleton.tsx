import { cn } from "@/lib/utils";

/** Bloco cinza com brilho passando (skeleton). Dê o tamanho pelo className. */
export function Skeleton({
  className,
  escuro = false,
}: {
  className?: string;
  /** Use sobre fundos escuros (tira da ordem, balão do chat). */
  escuro?: boolean;
}) {
  return <div aria-hidden className={cn("esqueleto", escuro && "esqueleto-escuro", className)} />;
}
