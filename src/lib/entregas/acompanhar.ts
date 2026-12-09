import "server-only";
import { timingSafeEqual } from "crypto";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { COORDENADAS_CIDADES } from "@/lib/coordenadas-cidades";
import { ETAPAS } from "@/lib/entregas/etapas";
import { paraMs } from "@/lib/assinaturas/vencimento";

export interface Rastreio {
  etapas: Record<string, number>;
  posicao: { lat: number; lon: number; precisao: number; em: number } | null;
  trilha: [number, number][];
  compartilhando: boolean;
  origem: [number, number] | null;
  destino: [number, number] | null;
}

function igual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Lê a entrega do link público. Devolve null se o código não bater. */
export async function lerEntregaPublica(id: string, token: string) {
  if (!(id.length < 64 && /^[A-Za-z0-9]+$/.test(id)) || !token) return null;
  const db = getAdminDb();
  const d = await db
    .collection(COLLECTIONS.entregas)
    .doc(id)
    .get()
    .then((s) => s.data())
    .catch(() => undefined);
  if (!d || typeof d.token !== "string" || !igual(d.token, token)) return null;

  const frete = await db
    .collection(COLLECTIONS.fretes)
    .doc(id)
    .get()
    .then((s) => s.data())
    .catch(() => undefined);

  const etapas: Record<string, number> = {};
  for (const e of ETAPAS) {
    const v = paraMs(d[e.id]);
    if (v) etapas[e.id] = v;
  }
  const em = paraMs(d.posicao?.em);
  const rastreio: Rastreio = {
    etapas,
    posicao:
      d.posicao && em && !etapas.entregue
        ? { lat: d.posicao.lat, lon: d.posicao.lon, precisao: d.posicao.precisao ?? 0, em }
        : null,
    trilha: etapas.entregue
      ? []
      : (Array.isArray(d.trilha) ? d.trilha : []).map((p: { lat: number; lon: number }) => [p.lat, p.lon]),
    compartilhando: !!d.compartilhando && !etapas.entregue,
    origem: frete ? COORDENADAS_CIDADES[`${frete.estadoOrigem}|${frete.cidadeOrigem}`] ?? null : null,
    destino: frete ? COORDENADAS_CIDADES[`${frete.estadoDestino}|${frete.cidadeDestino}`] ?? null : null,
  };
  return { dados: d, rastreio };
}
