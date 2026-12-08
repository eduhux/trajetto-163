import type { Plano } from "@/types";

/** Dias de tolerancia depois da data de cobranca, enquanto o Mercado Pago tenta cobrar. */
export const DIAS_TOLERANCIA = 3;

const DIA_MS = 24 * 60 * 60 * 1000;

interface DadosPlano {
  plano?: Plano | string | null;
  planoExpiraEm?: unknown;
  planoCancelado?: boolean | null;
}

/** Converte Timestamp do Firestore, Date ou numero em milissegundos. */
export function paraMs(v: unknown): number | null {
  if (!v) return null;
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.getTime();
  const t = v as { toMillis?: () => number };
  return typeof t.toMillis === "function" ? t.toMillis() : null;
}

/**
 * O Premium venceu?
 * - Cancelado: vale ate a data paga e acaba nela.
 * - Renovacao automatica: ganha alguns dias de tolerancia para a cobranca cair.
 * - Sem data (Premium dado manualmente pelo admin): nao vence sozinho.
 */
export function planoVencido(dados: DadosPlano, agora = Date.now()): boolean {
  if (!dados.plano || dados.plano === "gratuito") return false;
  const expira = paraMs(dados.planoExpiraEm);
  if (expira === null) return false;
  const limite = dados.planoCancelado ? expira : expira + DIAS_TOLERANCIA * DIA_MS;
  return agora > limite;
}

/** O plano que vale agora, ja considerando o vencimento. */
export function planoEfetivo(dados: DadosPlano, agora = Date.now()): Plano {
  if (!dados.plano || planoVencido(dados, agora)) return "gratuito";
  return dados.plano as Plano;
}
