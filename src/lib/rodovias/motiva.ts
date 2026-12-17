/**
 * Ocorrências da Motiva Pantanal na BR-163/MS (interdições e pare e siga),
 * lidas do mapa público da concessionária. Ocorrência que some do mapa vira
 * "Liberado" no portal.
 */
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { liberarNovaTentativa, notificar, reservarLeitura, type AvisoRodovia, type TipoAviso } from "./dnit";

export const PAGINA_MOTIVA = "https://rodovias.motiva.com.br/pantanal/";
const API = "https://rodovias.motiva.com.br/bin/mapConcession/?action=home&id=msvia";
const PREFIXO = "motiva-";

interface Ocorrencia {
  id: string;
  description?: string;
  reason?: string;
  trafficCondition?: string;
  type?: string;
  updatedAt?: string;
  kilometerMarkerInitial?: { officialKilometer?: number };
  kilometerMarkerEnd?: { officialKilometer?: number };
}

/** Só entram no portal pista fechada e pare e siga; tráfego lento fica de fora. */
function tipoDa(o: Ocorrencia): TipoAviso | null {
  const c = (o.trafficCondition ?? "").toLowerCase();
  if (c === "closed") return o.type === "RoadWork" ? "obras" : "interdicao";
  if (c.includes("stop") || c.includes("partial") || c.includes("lane")) return "parcial";
  return null;
}

const frase = (s: string) => {
  const t = s.trim().toLowerCase();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
};

/** Monta título e detalhe a partir do texto da concessionária. */
export function lerOcorrencia(o: Ocorrencia, sentido: string): AvisoRodovia | null {
  const tipo = tipoDa(o);
  if (!tipo || !o.id) return null;
  const texto = (o.description ?? "")
    .replace(/^BR-163\/MS:\s*/i, "")
    .replace(/\.?\s*km inicial:.*$/i, "")
    .trim();
  const [principal, ...resto] = texto.split(/\.(?=\S)/);
  const kmI = o.kilometerMarkerInitial?.officialKilometer;
  const kmF = o.kilometerMarkerEnd?.officialKilometer;
  const km = kmI == null ? "" : kmF != null && kmF !== kmI ? `km ${Math.min(kmI, kmF)} a ${Math.max(kmI, kmF)}` : `km ${kmI}`;
  const detalhe = resto.join(". ").trim();
  const publicadoMs = Date.parse(o.updatedAt ?? "") || Date.now();
  return {
    id: `${PREFIXO}${o.id}`,
    titulo: `${(principal || `Ocorrência no ${sentido}`).replace(/ na pista Expressa/i, "").trim()}${km ? ` (${km})` : ""}`,
    descricao: detalhe ? `${frase(detalhe)}${/[.!]$/.test(detalhe) ? "" : "."}` : o.reason,
    url: PAGINA_MOTIVA,
    uf: "MS",
    rodovias: ["BR-163"],
    tipo,
    publicadoMs,
    fonte: "Motiva Pantanal",
  };
}

async function baixarOcorrencias(): Promise<AvisoRodovia[] | null> {
  const r = await fetch(API, {
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "pt-BR,pt;q=0.9",
      Referer: PAGINA_MOTIVA,
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    },
  });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  const grupos = j?.data?.data?.concessionOccurrences;
  if (!Array.isArray(grupos)) return null;
  const avisos: AvisoRodovia[] = [];
  for (const g of grupos) {
    const sentido = g?.direction?.name ?? "";
    for (const o of g?.occurrences ?? []) {
      const a = lerOcorrencia(o, sentido);
      if (a) avisos.push(a);
    }
  }
  return avisos;
}

/** Grava as ocorrências novas, atualiza as que mudaram e libera as que saíram do mapa. */
export async function atualizarMotiva(forcar = false): Promise<number> {
  const primeiraVez = await reservarLeitura("rodovias_motiva", forcar);
  if (primeiraVez === null) return 0;

  const atuais = await baixarOcorrencias();
  // Resposta estranha: não mexe em nada, para não "liberar" pista fechada por engano.
  if (!atuais) {
    await liberarNovaTentativa("rodovias_motiva", "resposta inesperada");
    return -1;
  }

  const db = getAdminDb();
  const col = db.collection(COLLECTIONS.avisosRodovias);
  const ativosSnap = await col.where("ativo", "==", true).where("fonte", "==", "Motiva Pantanal").get();
  const ativos = new Map(ativosSnap.docs.map((d) => [d.id, d]));
  const existentes = atuais.length ? await db.getAll(...atuais.map((a) => col.doc(a.id))) : [];

  const lote = db.batch();
  const novos: AvisoRodovia[] = [];
  atuais.forEach((a, i) => {
    const dados = {
      ...a,
      ativo: true,
      publicadoEm: Timestamp.fromMillis(a.publicadoMs),
      vistoEm: FieldValue.serverTimestamp(),
    };
    if (!existentes[i].exists) {
      novos.push(a);
      lote.set(col.doc(a.id), { ...dados, criadoEm: FieldValue.serverTimestamp() });
    } else {
      lote.set(col.doc(a.id), dados, { merge: true });
    }
    ativos.delete(a.id);
  });
  // Saiu do mapa da concessionária: trecho liberado.
  const agora = Date.now();
  for (const [id, d] of ativos) {
    const x = d.data();
    lote.set(
      col.doc(id),
      {
        ativo: false,
        tipo: "liberado",
        titulo: `Liberado: ${x.titulo}`,
        descricao: "A ocorrência saiu do mapa da concessionária. Confira as condições antes de sair.",
        publicadoMs: agora,
        publicadoEm: Timestamp.fromMillis(agora),
        liberadoEm: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  }
  await lote.commit();

  if (!primeiraVez) {
    for (const a of novos.filter((n) => n.tipo === "interdicao").slice(0, 5)) await notificar(a).catch(() => {});
  }
  return novos.length;
}
