import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** Selo Profissional: RNTRC (motorista) ou CNPJ (empresa) conferido, com plano Pro ativo. */
export function SeloProfissional({ className }: { className?: string }) {
  return (
    <span
      title="Documentos profissionais conferidos pela equipe do Trajjeto"
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-carbon-900 px-1.5 py-0.5 text-xs font-medium text-white",
        className,
      )}
    >
      <ShieldCheck className="size-3.5" aria-hidden />
      Profissional
    </span>
  );
}
