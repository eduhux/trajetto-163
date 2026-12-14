import { inflateRawSync } from "node:zlib";
import { getAdminDb } from "@/lib/firebase/admin";
import { DIESEL_ANP_BASE, type DieselSemana } from "@/config/diesel-anp";
import { NOMES_ESTADOS, type EstadoUF } from "@/types";

const PAGINA_ANP =
  "https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas";
const DOC = { col: "config", id: "diesel_anp" };

const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();
const UF_PELO_NOME: Record<string, EstadoUF> = Object.fromEntries(
  (Object.entries(NOMES_ESTADOS) as [EstadoUF, string][]).map(([uf, nome]) => [semAcento(nome), uf]),
);

/** Lê os arquivos de dentro de um .xlsx (que é um zip). */
function abrirZip(buf: Buffer): Map<string, string> {
  const arquivos = new Map<string, string>();
  let fim = buf.length - 22;
  while (fim > 0 && buf.readUInt32LE(fim) !== 0x06054b50) fim--;
  const total = buf.readUInt16LE(fim + 10);
  let p = buf.readUInt32LE(fim + 16);
  for (let i = 0; i < total; i++) {
    const metodo = buf.readUInt16LE(p + 10);
    const tamanho = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28);
    const el = buf.readUInt16LE(p + 30);
    const cl = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nome = buf.toString("utf8", p + 46, p + 46 + nl);
    if (nome.startsWith("xl/")) {
      const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const dados = buf.subarray(ini, ini + tamanho);
      arquivos.set(nome, (metodo === 0 ? dados : inflateRawSync(dados)).toString("utf8"));
    }
    p += 46 + nl + el + cl;
  }
  return arquivos;
}

/** Diesel S10 por estado na planilha semanal da ANP (aba ESTADOS). */
function lerPlanilha(buf: Buffer): Partial<Record<EstadoUF, number>> {
  const zip = abrirZip(buf);
  const textos = [...(zip.get("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    [...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((x) => x[1]).join(""),
  );
  const livro = zip.get("xl/workbook.xml") ?? "";
  const abas = [...livro.matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((m) => m[1]);
  const idx = abas.findIndex((a) => semAcento(a) === "ESTADOS");
  const aba = zip.get(`xl/worksheets/sheet${idx + 1}.xml`) ?? "";
  const porUF: Partial<Record<EstadoUF, number>> = {};
  for (const linha of aba.matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)) {
    const c: Record<string, string> = {};
    for (const x of linha[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>(?:<f>[^<]*<\/f>)?<v>([^<]*)<\/v><\/c>/g)) {
      c[x[1]] = /t="s"/.test(x[2]) ? (textos[Number(x[3])] ?? "") : x[3];
    }
    if (semAcento(c.E ?? "") !== "OLEO DIESEL S10") continue;
    const uf = UF_PELO_NOME[semAcento(c.D ?? "")];
    const preco = Number(c.H);
    if (uf && preco > 3 && preco < 20) porUF[uf] = Math.round(preco * 100) / 100;
  }
  return porUF;
}

/** Baixa a planilha mais recente da ANP e guarda. Devolve a semana lida. */
export async function atualizarDieselAnp(): Promise<string | null> {
  const pagina = await fetch(PAGINA_ANP, { signal: AbortSignal.timeout(20000), cache: "no-store" }).then((r) =>
    r.ok ? r.text() : "",
  );
  const link = pagina.match(/href="([^"]*resumo_semanal_lpc[^"]*\.xlsx)"/i)?.[1];
  if (!link) return null;
  const url = new URL(link, PAGINA_ANP).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), cache: "no-store" });
  if (!res.ok) return null;
  const porUF = lerPlanilha(Buffer.from(await res.arrayBuffer()));
  if (Object.keys(porUF).length < 20) return null;

  const d = url.match(/(\d{4})[-_](\d{2})[-_](\d{2})[-_](\d{4})[-_](\d{2})[-_](\d{1,2})/);
  const semana = d ? `${d[3]}/${d[2]}/${d[1]} a ${d[6].padStart(2, "0")}/${d[5]}/${d[4]}` : "última semana";
  await getAdminDb()
    .collection(DOC.col)
    .doc(DOC.id)
    .set({ semana, porUF, atualizadoEm: new Date() }, { merge: true });
  return semana;
}

/**
 * Atualiza se o guardado tiver mais de 7 dias, tentando no máximo a cada 6 horas.
 * Chamada depois da resposta, sem atrasar quem abriu a calculadora.
 */
export async function atualizarDieselSeVelho(): Promise<void> {
  const ref = getAdminDb().collection(DOC.col).doc(DOC.id);
  const d = (await ref.get()).data();
  const agora = Date.now();
  const atualizado = d?.atualizadoEm?.toMillis?.() ?? 0;
  const tentativa = d?.tentativaEm?.toMillis?.() ?? 0;
  if (agora - atualizado < 7 * 86400000 || agora - tentativa < 6 * 3600000) return;
  await ref.set({ tentativaEm: new Date() }, { merge: true });
  try {
    const semana = await atualizarDieselAnp();
    console.log("Diesel ANP:", semana ?? "planilha não encontrada");
  } catch (e) {
    console.error("Diesel ANP: falha ao atualizar", e);
  }
}

/** Diesel por estado: o guardado no banco ou, se ainda não houver, a base fixa. */
export async function lerDieselAnp(): Promise<DieselSemana & { atualizadoEm?: number }> {
  try {
    const snap = await getAdminDb().collection(DOC.col).doc(DOC.id).get();
    const d = snap.data();
    if (d?.porUF && Object.keys(d.porUF).length >= 20) {
      return { semana: String(d.semana), porUF: d.porUF, atualizadoEm: d.atualizadoEm?.toMillis?.() };
    }
  } catch {
    // sem banco: usa a base
  }
  return DIESEL_ANP_BASE;
}
