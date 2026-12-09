import Link from "next/link";
import { ArrowRight, Clock, ShieldAlert } from "lucide-react";
import type { MotoristaDoc } from "@/types";

/**
 * Situação do cadastro do motorista na conferência da administração.
 * Some quando ele já tem o selo de verificado.
 */
export function AvisoVerificacao({ motorista }: { motorista: MotoristaDoc | null }) {
  if (!motorista || motorista.verificado) return null;

  if (motorista.recusado) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-destructive/25 bg-destructive/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <p className="font-medium">Seu cadastro não foi aprovado</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {motorista.motivoRecusa ? `Motivo: ${motorista.motivoRecusa}. ` : ""}
              Corrija os dados no seu perfil para pedir uma nova conferência.
            </p>
          </div>
        </div>
        <Link
          href="/perfil"
          className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-destructive"
        >
          Corrigir dados
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex gap-3 rounded-2xl border border-foreground/[0.08] bg-card p-4">
      <Clock className="mt-0.5 size-5 shrink-0 text-rodovia-400" />
      <div>
        <p className="font-medium">Cadastro em conferência</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Vamos pedir pelo WhatsApp a foto da sua CNH e do documento do veículo. Depois da
          conferência, você ganha o selo de verificado e passa mais confiança para os clientes.
        </p>
      </div>
    </div>
  );
}
