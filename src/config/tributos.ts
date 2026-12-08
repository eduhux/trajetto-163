/**
 * Aliquotas da Reforma Tributaria usadas no "Frete liquido".
 *
 * Quando o governo publicar uma alíquota nova, troque o número aqui
 * e suba o arquivo. O site inteiro passa a usar o valor novo.
 */

export interface AliquotasAno {
  ano: number;
  /** CBS, em porcentagem. */
  cbs: number;
  /** IBS estadual, em porcentagem. */
  ibsEstadual: number;
  /** IBS municipal, em porcentagem. */
  ibsMunicipal: number;
  /** Ano de teste: o valor sai na nota, mas é compensado com PIS e Cofins. */
  teste: boolean;
  /** Explicação curta mostrada na tela. */
  nota: string;
}

export const ALIQUOTAS: Record<number, AliquotasAno> = {
  2026: {
    ano: 2026,
    cbs: 0.9,
    ibsEstadual: 0.1,
    ibsMunicipal: 0,
    teste: true,
    nota: "Ano de teste. CBS e IBS aparecem na nota, mas são compensados com PIS e Cofins, então não pesam no bolso.",
  },
  2027: {
    ano: 2027,
    cbs: 11.2,
    ibsEstadual: 0.05,
    ibsMunicipal: 0.05,
    teste: false,
    nota: "CBS de 11,2%: referência de 11,3% calculada pelo TCU, menos 0,1 ponto previsto em lei. PIS e Cofins deixam de existir.",
  },
  2028: {
    ano: 2028,
    cbs: 11.2,
    ibsEstadual: 0.05,
    ibsMunicipal: 0.05,
    teste: false,
    nota: "Mesma alíquota de 2027 até o TCU calcular a de 2028.",
  },
};

export const ANOS_DISPONIVEIS = Object.keys(ALIQUOTAS).map(Number).sort();

/** Ano usado quando ninguém escolhe: o primeiro ano em que o imposto pesa de verdade. */
export const ANO_PADRAO = 2027;

/** Código do serviço (NBS): transporte rodoviário de cargas não classificadas em outro item. */
export const NBS_FRETE_RODOVIARIO = "105011900";

/** Tributação integral, sem redução. Frete de carga não tem alíquota reduzida na LC 214/2025. */
export const CST_INTEGRAL = "000";
export const CCLASSTRIB_INTEGRAL = "000001";

export type RegimeTributario = "regular" | "simples" | "autonomo";

export const REGIMES: { id: RegimeTributario; rotulo: string; ajuda: string }[] = [
  {
    id: "regular",
    rotulo: "Empresa no regime normal",
    ajuda: "Lucro presumido ou lucro real. Paga CBS e IBS por fora, destacados na nota.",
  },
  {
    id: "simples",
    rotulo: "Simples Nacional ou MEI",
    ajuda: "O imposto já vai dentro do DAS. Se você optou por pagar CBS e IBS por fora, escolha o regime normal.",
  },
  {
    id: "autonomo",
    rotulo: "Autônomo pessoa física",
    ajuda: "Caminhoneiro autônomo sem empresa, em geral, não recolhe CBS e IBS. Confirme com seu contador.",
  },
];

export const AVISO_ESTIMATIVA =
  "Valor estimado, só de CBS e IBS. Não inclui ICMS, imposto de renda nem outros custos. Confirme com seu contador.";

/** Alíquotas do ano, caindo para o ano mais próximo cadastrado. */
export function aliquotasDoAno(ano: number): AliquotasAno {
  if (ALIQUOTAS[ano]) return ALIQUOTAS[ano];
  const anos = ANOS_DISPONIVEIS;
  return ALIQUOTAS[ano < anos[0] ? anos[0] : anos[anos.length - 1]];
}
