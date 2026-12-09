/**
 * Estimativas rápidas de rota e custo, sem chamar serviço de mapa.
 * Usadas no card do frete e na tela de publicar. Para a conta exata
 * (rota desenhada e praças reais), a pessoa abre o Custo da viagem.
 */
import { COORDENADAS_CIDADES } from "@/lib/coordenadas-cidades";
import {
  CONSUMO_PADRAO,
  DIESEL_REFERENCIA,
  TARIFA_MEDIA_POR_EIXO,
  pisoAntt,
  type Eixos,
} from "@/config/custos-viagem";
import type { TipoVeiculo } from "@/types";

/** Estrada é mais longa que a linha reta. Campo Grande → Campinas: 828 km em linha reta, 930 por estrada (1,12). */
const FATOR_ESTRADA = 1.13;
/** Uma praça de pedágio a cada ~66 km, média observada no corredor. */
const KM_POR_PRACA = 66;

function linhaReta(a: [number, number], b: [number, number]) {
  const R = 6371;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Quilometragem aproximada por estrada entre duas cidades. Null se faltar a cidade. */
export function kmEstimado(
  ufOrigem: string,
  cidadeOrigem: string,
  ufDestino: string,
  cidadeDestino: string,
): number | null {
  const a = COORDENADAS_CIDADES[`${ufOrigem}|${cidadeOrigem}`];
  const b = COORDENADAS_CIDADES[`${ufDestino}|${cidadeDestino}`];
  if (!a || !b) return null;
  return Math.max(10, Math.round(linhaReta(a, b) * FATOR_ESTRADA));
}

/** Eixos típicos de cada tipo de veículo (carreta padrão: 5). */
export function eixosDoVeiculo(tipo?: TipoVeiculo | string | null): Eixos {
  switch (tipo) {
    case "caminhao_3_4":
    case "caminhao_toco":
    case "utilitario":
    case "van":
    case "carro":
    case "moto":
      return 2;
    case "caminhao_truck":
      return 3;
    default:
      return 5;
  }
}

export interface Estimativa {
  km: number;
  custoDiesel: number;
  pedagio: number;
  custo: number;
  piso: number;
  lucro: number | null;
  /** valor do frete comparado ao piso: abaixo, perto (até 10% acima) ou acima */
  situacao: "abaixo" | "justo" | "bom" | null;
}

/** Diesel + pedágio de ida e piso ANTT (carga geral) para um valor de frete. */
export function estimarViagem(km: number, eixos: Eixos, valorFrete: number | null): Estimativa {
  const litros = km / CONSUMO_PADRAO[eixos];
  const custoDiesel = litros * DIESEL_REFERENCIA;
  const pedagio = Math.round(km / KM_POR_PRACA) * TARIFA_MEDIA_POR_EIXO * eixos;
  const custo = custoDiesel + pedagio;
  const piso = pisoAntt(km, eixos, "geral").valor;
  const tem = valorFrete !== null && valorFrete > 0;
  return {
    km,
    custoDiesel,
    pedagio,
    custo,
    piso,
    lucro: tem ? valorFrete! - custo : null,
    situacao: !tem ? null : valorFrete! < piso ? "abaixo" : valorFrete! < piso * 1.1 ? "justo" : "bom",
  };
}
