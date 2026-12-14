import type { EstadoUF } from "@/types";

/**
 * Diesel S10: preço médio de revenda por estado no Levantamento de Preços de
 * Combustíveis da ANP. Este é o último valor conferido à mão; o servidor
 * atualiza toda semana a partir da planilha da ANP (lib/diesel/anp.ts).
 */
export interface DieselSemana {
  semana: string;
  porUF: Partial<Record<EstadoUF, number>>;
}

export const DIESEL_ANP_BASE: DieselSemana = {
  semana: "06/12/2026 a 12/12/2026",
  porUF: {
    AC: 8.23, AL: 7.27, AP: 7.25, AM: 7.07, BA: 7, CE: 7.17, DF: 7.2, ES: 6.91, GO: 6.84,
    MA: 7.12, MT: 7.15, MS: 7.3, MG: 6.92, PA: 7.35, PB: 7.15, PR: 7.23, PE: 6.79, PI: 7.54,
    RJ: 7.13, RN: 7.2, RS: 7.07, RO: 7.5, RR: 7.6, SC: 7.17, SP: 7.18, SE: 6.85, TO: 7.12,
  },
};
