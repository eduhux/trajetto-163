import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** Selo de motorista conferido pela administracao do Trajjeto. */
export function SeloVerificado({ className }: { className?: string }) {
  return (
    <span
      title="Dados conferidos pela equipe do Trajjeto"
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-trajetto/10 px-1.5 py-0.5 text-xs font-medium text-trajetto",
        className,
      )}
    >
      <BadgeCheck className="size-3.5" aria-hidden />
      Verificado
    </span>
  );
}
