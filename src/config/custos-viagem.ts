/**
 * Dados da calculadora "Custo da viagem".
 *
 * Piso mínimo da ANTT: Tabela A (carga lotação, composição veicular ou
 * caminhão simples) da Portaria SUROC nº 22, de 28/09/2026, vigente desde
 * 30/09/2026. Quando a ANTT publicar tabela nova, troque os números aqui.
 */

export const ANTT_FONTE = "Portaria SUROC nº 22/2026 (vigente desde 30/09/2026)";

/** Diesel S10 de referência usado pela ANTT nessa tabela, em R$/litro. */
export const DIESEL_REFERENCIA = 7.33;

export const EIXOS = [2, 3, 4, 5, 6, 7, 9] as const;
export type Eixos = (typeof EIXOS)[number];

export type TipoCarga =
  | "geral"
  | "granel_solido"
  | "granel_liquido"
  | "frigorificada"
  | "neogranel"
  | "perigosa_geral";

export const TIPOS_CARGA: { id: TipoCarga; rotulo: string }[] = [
  { id: "geral", rotulo: "Carga geral" },
  { id: "granel_solido", rotulo: "Granel sólido" },
  { id: "granel_liquido", rotulo: "Granel líquido" },
  { id: "frigorificada", rotulo: "Frigorificada ou aquecida" },
  { id: "neogranel", rotulo: "Neogranel" },
  { id: "perigosa_geral", rotulo: "Perigosa (carga geral)" },
];

/** CCD (R$/km) e CC (R$) por número de eixos carregados: 2, 3, 4, 5, 6, 7 e 9. */
const TABELA_A: Record<TipoCarga, { ccd: number[]; cc: number[] }> = {
  geral: {
    ccd: [4.0738, 5.2177, 5.918, 6.8284, 7.5347, 8.2727, 9.4114],
    cc: [451.84, 541.86, 588.86, 657.56, 671.93, 831.66, 903.32],
  },
  granel_solido: {
    ccd: [4.1056, 5.2555, 5.9476, 6.8548, 7.5641, 8.2316, 9.4318],
    cc: [460.59, 552.24, 597.0, 664.83, 680.01, 820.34, 908.91],
  },
  granel_liquido: {
    ccd: [4.1796, 5.3511, 6.1019, 7.0226, 7.7372, 8.37, 9.5909],
    cc: [471.98, 569.57, 621.52, 693.08, 709.72, 840.5, 934.76],
  },
  frigorificada: {
    ccd: [4.8234, 6.1659, 7.0345, 8.0623, 8.8911, 9.8134, 11.1479],
    cc: [520.07, 623.27, 686.63, 757.98, 772.35, 982.76, 1067.06],
  },
  neogranel: {
    ccd: [3.6743, 5.2162, 5.9453, 6.8284, 7.5347, 8.2727, 9.4114],
    cc: [451.84, 541.44, 596.35, 657.56, 671.93, 831.66, 903.32],
  },
  perigosa_geral: {
    ccd: [4.4482, 5.6021, 6.3392, 7.2495, 7.9558, 8.7121, 9.8588],
    cc: [549.81, 642.55, 694.66, 763.36, 777.73, 942.48, 1016.33],
  },
};

/** Piso mínimo do frete (só a ida): km × CCD + CC. */
export function pisoAntt(km: number, eixos: Eixos, tipo: TipoCarga) {
  const i = EIXOS.indexOf(eixos);
  const t = TABELA_A[tipo];
  const ccd = t.ccd[i];
  const cc = t.cc[i];
  return { ccd, cc, valor: Math.round((km * ccd + cc) * 100) / 100 };
}

/** Consumo médio carregado (km por litro), só para preencher o campo. */
export const CONSUMO_PADRAO: Record<Eixos, number> = {
  2: 5,
  3: 3.6,
  4: 3,
  5: 2.6,
  6: 2.3,
  7: 2.1,
  9: 1.9,
};

/**
 * Tarifa média de pedágio por eixo, em R$, usada na estimativa automática.
 * Em SP e nas federais, caminhão paga a tarifa base vezes o número de eixos.
 * Cada praça tem seu preço; por isso a pessoa pode ajustar a média na tela.
 */
export const TARIFA_MEDIA_POR_EIXO = 13;
