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

/**
 * Eixos prováveis pelo peso da carga (capacidade típica de cada composição):
 * toco até 6 t, truck 14 t, bitruck 19 t, carreta 5 eixos 27 t,
 * carreta 6 eixos 33 t, bitrem 40 t, rodotrem acima disso.
 */
export function eixosPeloPeso(kg?: number | null): Eixos {
  const t = Number(kg) || 0;
  if (t <= 0) return 5;
  if (t <= 6000) return 2;
  if (t <= 14000) return 3;
  if (t <= 19000) return 4;
  if (t <= 27000) return 5;
  if (t <= 33000) return 6;
  if (t <= 40000) return 7;
  return 9;
}

/** Piso ANTT da rota para um frete (eixos pelo peso). Null se faltar cidade. */
export function pisoDoFrete(f: {
  estadoOrigem?: string;
  cidadeOrigem?: string;
  estadoDestino?: string;
  cidadeDestino?: string;
  pesoKg?: number | null;
  veiculos?: string[] | null;
}): { piso: number; eixos: Eixos; km: number } | null {
  if (!f.estadoOrigem || !f.cidadeOrigem || !f.estadoDestino || !f.cidadeDestino) return null;
  const km = kmEstimado(f.estadoOrigem, f.cidadeOrigem, f.estadoDestino, f.cidadeDestino);
  if (!km) return null;
  const eixos = f.veiculos?.length
    ? (Math.min(...f.veiculos.map((v) => eixosDoVeiculo(v))) as Eixos)
    : eixosPeloPeso(f.pesoKg);
  return { piso: pisoAntt(km, eixos, "geral").valor, eixos, km };
}

/** Eixos típicos de cada tipo de veículo (carreta padrão: 5). */
export function eixosDoVeiculo(tipo?: TipoVeiculo | string | null): Eixos {
  switch (tipo) {
    case "vuc":
    case "caminhao_3_4":
    case "caminhao_toco":
    case "utilitario":
    case "van":
    case "carro":
    case "moto":
      return 2;
    case "caminhao_truck":
      return 3;
    case "bitruck":
      return 4;
    case "carreta_ls":
    case "vanderleia":
      return 6;
    case "bitrem":
      return 7;
    case "rodotrem":
      return 9;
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
