/**
 * Alertas que as Defesas Civis (em MS, ligada ao Corpo de Bombeiros) enviam à
 * população pela IDAP, o sistema nacional de alertas. O feed oficial guarda só
 * cerca de 12 horas, então cada alerta lido fica gravado até vencer.
 */
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import type { EstadoUF } from "@/types";
import { decodificar, liberarNovaTentativa, notificar, reservarLeitura, type AvisoRodovia } from "./dnit";

export const FEED_IDAP = "https://idapfile.mdr.gov.br/idap/api/rss/cap";
export const PAGINA_DEFESA_CIVIL = "https://www.gov.br/mdr/pt-br/assuntos/protecao-e-defesa-civil/defesa-civil-alerta";
const PREFIXO = "dc-";

const UF_IBGE: Record<string, EstadoUF> = {
  "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
  "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA",
  "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR", "42": "SC", "43": "RS",
  "50": "MS", "51": "MT", "52": "GO", "53": "DF",
};
const UFS = new Set(Object.values(UF_IBGE));

const GRAVIDADE: Record<string, string> = {
  Extreme: "Extrema",
  Severe: "Severa",
  Moderate: "Moderada",
  Minor: "Baixa",
};

const tag = (bloco: string, nome: string) => {
  const m = bloco.match(new RegExp(`<${nome}>([\\s\\S]*?)</${nome}>`));
  return m ? decodificar(m[1]) : "";
};

const idSeguro = (s: string) => PREFIXO + s.replace(/[^\w-]+/g, "_").slice(0, 200);

/** Lê os alertas do feed CAP. Cancelamentos vêm em `cancelados`. */
export function lerFeed(xml: string) {
  const alertas: AvisoRodovia[] = [];
  const cancelados: string[] = [];
  for (const m of xml.matchAll(/<alert[\s>][\s\S]*?<\/alert>/g)) {
    const a = m[0];
    if (tag(a, "status") !== "Actual") continue;
    const identificador = tag(a, "identifier");
    const tipoMsg = tag(a, "msgType");
    if (!identificador) continue;
    if (tipoMsg === "Cancel") {
      for (const ref of tag(a, "references").split(/\s+/)) {
        const id = ref.split(",")[1];
        if (id) cancelados.push(idSeguro(id));
      }
      continue;
    }
    const info = a.match(/<info>[\s\S]*?<\/info>/)?.[0] ?? a;
    const evento = tag(info, "event");
    const gravidade = GRAVIDADE[tag(info, "severity")] ?? "";
    const expira = Date.parse(tag(info, "expires"));
    const enviado = Date.parse(tag(a, "sent")) || Date.now();
    const areas = [...info.matchAll(/<areaDesc>([\s\S]*?)<\/areaDesc>/g)].map((x) => decodificar(x[1]));
    const codigos = [...info.matchAll(/<valueName>IBGE<\/valueName>\s*<value>(\d+)<\/value>/g)].map((x) => x[1]);
    let uf: EstadoUF | null = codigos.length ? (UF_IBGE[codigos[0].slice(0, 2)] ?? null) : null;
    if (!uf) {
      const sigla = (areas[0] ?? tag(info, "senderName")).match(/[/(]\s*([A-Z]{2})\s*\)?\s*$/)?.[1];
      if (sigla && UFS.has(sigla as EstadoUF)) uf = sigla as EstadoUF;
    }
    const cidades = [...new Set(areas.map((x) => x.replace(/\s*\/\s*[A-Z]{2}$/, "")))];
    const onde = cidades.length > 3 ? `${cidades.slice(0, 3).join(", ")} e mais ${cidades.length - 3}` : cidades.join(", ");
    alertas.push({
      id: idSeguro(identificador),
      titulo: `${evento ? evento[0] + evento.slice(1).toLowerCase() : "Alerta"}${onde ? ` · ${onde}` : ""}`,
      descricao: tag(info, "headline").replace(/^Defesa Civil:\s*/i, "") || tag(info, "description"),
      url: tag(info, "web") || PAGINA_DEFESA_CIVIL,
      uf,
      rodovias: [],
      tipo: "defesa_civil",
      publicadoMs: enviado,
      fonte: tag(info, "senderName") || "Defesa Civil",
      gravidade,
      expiraMs: Number.isFinite(expira) ? expira : enviado + 24 * 3600_000,
    });
  }
  return { alertas, cancelados };
}

/** Grava os alertas novos e encerra os cancelados. */
export async function atualizarDefesaCivil(forcar = false): Promise<number> {
  const primeiraVez = await reservarLeitura("rodovias_defesa_civil", forcar);
  if (primeiraVez === null) return 0;

  let xml = "";
  try {
    const r = await fetch(FEED_IDAP, {
      signal: AbortSignal.timeout(45000),
      cache: "no-store",
      headers: { Accept: "application/atom+xml, application/xml, */*", "User-Agent": "Mozilla/5.0 (compatible; Trajjeto163/1.0; +https://trajjeto163.com.br)" },
    });
    xml = await r.text();
    if (!r.ok || !xml.includes("<feed")) throw new Error(`HTTP ${r.status}: ${xml.slice(0, 120)}`);
  } catch (e) {
    console.error("Defesa Civil (IDAP) não respondeu:", e);
    await liberarNovaTentativa("rodovias_defesa_civil", String(e).slice(0, 300));
    return -1;
  }
  const { alertas, cancelados } = lerFeed(xml);
  const agora = Date.now();
  const validos = alertas.filter((a) => (a.expiraMs ?? 0) > agora);

  const db = getAdminDb();
  const col = db.collection(COLLECTIONS.avisosRodovias);
  const existentes = validos.length ? await db.getAll(...validos.map((a) => col.doc(a.id))) : [];
  const novos = validos.filter((_, i) => !existentes[i].exists);

  const lote = db.batch();
  for (const a of novos) {
    lote.set(col.doc(a.id), {
      ...a,
      publicadoEm: Timestamp.fromMillis(a.publicadoMs),
      criadoEm: FieldValue.serverTimestamp(),
    });
  }
  const jaGravados = cancelados.length ? await db.getAll(...cancelados.map((id) => col.doc(id))) : [];
  const encerrar = jaGravados.filter((d) => d.exists);
  for (const d of encerrar) lote.update(d.ref, { expiraMs: agora, canceladoEm: FieldValue.serverTimestamp() });
  if (novos.length || encerrar.length) await lote.commit();

  // Celular: só alerta severo ou extremo, para não virar barulho.
  if (!primeiraVez) {
    const fortes = novos.filter((a) => a.uf && (a.gravidade === "Severa" || a.gravidade === "Extrema"));
    for (const a of fortes.slice(0, 5)) await notificar(a).catch(() => {});
  }
  return novos.length;
}
