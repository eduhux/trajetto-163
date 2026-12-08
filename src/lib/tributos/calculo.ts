import { aliquotasDoAno, type RegimeTributario } from "@/config/tributos";

/**
 * "recebo": o valor informado é o total que o cliente paga (com imposto dentro).
 * "cobrar": o valor informado é quanto a pessoa quer que sobre, livre de CBS e IBS.
 */
export type ModoCalculo = "recebo" | "cobrar";

export interface EntradaCalculo {
  modo: ModoCalculo;
  valor: number;
  ano: number;
  regime: RegimeTributario;
  /** Alíquota total (CBS + IBS) digitada pela pessoa. Substitui a tabela. */
  aliquotaPersonalizada?: number | null;
}

export interface ResultadoCalculo {
  modo: ModoCalculo;
  ano: number;
  regime: RegimeTributario;
  /** Base de cálculo: o que sobra para quem faz o frete. */
  liquido: number;
  cbs: number;
  ibs: number;
  impostos: number;
  /** Valor total da nota: base + CBS + IBS. */
  totalNota: number;
  aliquotaCbs: number;
  aliquotaIbs: number;
  aliquotaTotal: number;
  personalizada: boolean;
  anoTeste: boolean;
}

const arredondar = (v: number, casas: number) => {
  const f = 10 ** casas;
  return Math.round((v + Number.EPSILON) * f) / f;
};
const centavos = (v: number) => arredondar(v, 2);

/** Alíquotas de CBS e IBS (em %) para o regime e ano escolhidos. */
export function aliquotasAplicadas(
  ano: number,
  regime: RegimeTributario,
  personalizada?: number | null,
) {
  if (personalizada !== null && personalizada !== undefined && Number.isFinite(personalizada)) {
    const total = Math.min(Math.max(personalizada, 0), 100);
    return { cbs: total, ibsEstadual: 0, ibsMunicipal: 0, ibs: 0, total, personalizada: true };
  }
  if (regime !== "regular") {
    return { cbs: 0, ibsEstadual: 0, ibsMunicipal: 0, ibs: 0, total: 0, personalizada: false };
  }
  const a = aliquotasDoAno(ano);
  const ibs = arredondar(a.ibsEstadual + a.ibsMunicipal, 4);
  return {
    cbs: a.cbs,
    ibsEstadual: a.ibsEstadual,
    ibsMunicipal: a.ibsMunicipal,
    ibs,
    total: arredondar(a.cbs + ibs, 4),
    personalizada: false,
  };
}

/**
 * CBS e IBS são cobrados "por fora": somam em cima do valor do serviço.
 * Por isso, quem recebe R$ 1.000 livres cobra R$ 1.000 + impostos,
 * e de um total de R$ 1.000 sobra 1.000 / (1 + alíquota).
 */
export function calcularFrete(e: EntradaCalculo): ResultadoCalculo {
  const valor = Math.max(0, Number(e.valor) || 0);
  const a = aliquotasAplicadas(e.ano, e.regime, e.aliquotaPersonalizada);
  const fator = a.total / 100;

  // Base de cálculo: o que fica para quem faz o frete. Cada tributo é arredondado
  // separado, como faz a calculadora da Receita.
  const liquido = centavos(e.modo === "cobrar" ? valor : valor / (1 + fator));
  const cbs = centavos((liquido * a.cbs) / 100);
  const ibs = centavos(
    centavos((liquido * a.ibsEstadual) / 100) + centavos((liquido * a.ibsMunicipal) / 100),
  );
  const impostos = centavos(cbs + ibs);
  const totalNota = centavos(liquido + impostos);

  return {
    modo: e.modo,
    ano: e.ano,
    regime: e.regime,
    liquido,
    cbs,
    ibs,
    impostos,
    totalNota,
    aliquotaCbs: a.cbs,
    aliquotaIbs: a.ibs,
    aliquotaTotal: a.total,
    personalizada: a.personalizada,
    anoTeste: aliquotasDoAno(e.ano).teste,
  };
}

/** Formata porcentagem no padrão brasileiro: 11,3% */
export function formatarPercentual(v: number): string {
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

/** Primeiro ano em que CBS e IBS aparecem na nota. */
export const ANO_INICIO_REFORMA = 2026;

/**
 * Imposto estimado de um frete já fechado, pelo ano em que ele aconteceu.
 * O valor do frete é tratado como o total da nota. Antes de 2026 não havia CBS nem IBS.
 */
export function impostoDoFrete(valor: number, ano: number, regime: RegimeTributario) {
  const semImposto = !(valor > 0) || ano < ANO_INICIO_REFORMA;
  return calcularFrete({
    modo: "recebo",
    valor: valor > 0 ? valor : 0,
    ano: Math.max(ano, ANO_INICIO_REFORMA),
    regime: semImposto ? "autonomo" : regime,
  });
}
