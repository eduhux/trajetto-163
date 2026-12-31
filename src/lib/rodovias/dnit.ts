/**
 * Avisos de rodovia do DNIT ("Alertas DNIT"): lê a página oficial, guarda no
 * Firestore e avisa no celular os motoristas com rota no estado do aviso.
 */
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { avisar } from "@/lib/alertas/enviar";
import { NOMES_ESTADOS, type EstadoUF } from "@/types";

export const PAGINA_DNIT = "https://www.gov.br/dnit/pt-br/central-de-conteudos/noticias-alerta-de-servicos";
const META = { col: "config", id: "rodovias_dnit" };
/** Intervalo mínimo entre duas leituras da página do DNIT. */
const INTERVALO_MS = 15 * 60_000;
/** Avisos mais velhos que isso saem do portal. */
export const DIAS_NO_PORTAL = 10;

export type TipoAviso = "interdicao" | "parcial" | "restricao" | "obras" | "liberado" | "aviso" | "defesa_civil";

export interface AvisoRodovia {
  id: string;
  titulo: string;
  url: string;
  uf: EstadoUF | null;
  rodovias: string[];
  tipo: TipoAviso;
  publicadoMs: number;
  /** "DNIT", "Motiva Pantanal" ou "Defesa Civil". */
  fonte?: string;
  /** Detalhe do aviso, quando a fonte traz (desvio, km, orientação). */
  descricao?: string;
  /** Alertas da Defesa Civil: gravidade e validade. */
  gravidade?: string;
  expiraMs?: number;
  /** Ocorrência que a concessionária ainda mostra no mapa agora. */
  ativo?: boolean;
}

const semAcento = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const UF_PELO_NOME: Record<string, EstadoUF> = Object.fromEntries(
  (Object.entries(NOMES_ESTADOS) as [EstadoUF, string][]).map(([uf, nome]) => [semAcento(nome), uf]),
);

function decodificar(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tipo do aviso pelo título. A ordem importa: liberação vence interdição. */
export function classificar(titulo: string): TipoAviso {
  const t = semAcento(titulo);
  if (/liberad|normalizad|restabelecid|reabert|retomad/.test(t)) return "liberado";
  if (/pare e siga|meia pista|parcial|faixa/.test(t)) return "parcial";
  if (/interdi|bloquei|interromp|interrupcao|fechad|desabou|queda de ponte/.test(t)) return "interdicao";
  if (/restring|restricao|pesados|carga especial|limite de peso/.test(t)) return "restricao";
  if (/manutencao|obra|alterac|desvio|servico|pavimenta|detonac/.test(t)) return "obras";
  return "aviso";
}

function rodoviasDo(titulo: string): string[] {
  return [...new Set([...titulo.matchAll(/BR[-\s]?(\d{3})/gi)].map((m) => `BR-${m[1]}`))];
}

/** Lê os avisos de uma página da lista do DNIT. */
export function lerPagina(html: string): AvisoRodovia[] {
  const avisos: AvisoRodovia[] = [];
  for (const m of html.matchAll(/<article class="tileItem[\s\S]*?<\/article>/g)) {
    const bloco = m[0];
    const link = bloco.match(/<a class="summary url" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!link) continue;
    const url = link[1];
    const titulo = decodificar(link[2].replace(/<[^>]+>/g, ""));
    const estado = bloco.match(/class="link-category"[^>]*>([^<]+)<\/a>/)?.[1];
    const dia = bloco.match(/icon-day"><\/i>\s*(\d{2})\/(\d{2})\/(\d{4})/);
    const hora = bloco.match(/icon-hour"><\/i>\s*(\d{1,2})h(\d{2})/);
    if (!titulo || !dia) continue;
    // Horário de Brasília (UTC-3).
    const publicadoMs = Date.UTC(
      Number(dia[3]),
      Number(dia[2]) - 1,
      Number(dia[1]),
      Number(hora?.[1] ?? 12) + 3,
      Number(hora?.[2] ?? 0),
    );
    const id = (url.split("/").filter(Boolean).pop() ?? "").slice(0, 300);
    if (!id) continue;
    avisos.push({
      id,
      titulo,
      url,
      uf: estado ? (UF_PELO_NOME[semAcento(decodificar(estado))] ?? null) : null,
      rodovias: rodoviasDo(titulo),
      tipo: classificar(titulo),
      publicadoMs,
    });
  }
  return avisos;
}

async function baixar(url: string) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Trajjeto163/1.0; +https://trajjeto163.com.br)" },
  });
  return r.ok ? r.text() : "";
}

const ROTULO_ALERTA: Record<TipoAviso, string> = {
  interdicao: "Interdição",
  parcial: "Pare e siga",
  restricao: "Restrição",
  obras: "Obras",
  liberado: "Liberado",
  aviso: "Aviso",
  defesa_civil: "Alerta da Defesa Civil",
};

/** Motoristas com rota que começa ou termina no estado do aviso. */
export async function motoristasDoEstado(uf: EstadoUF) {
  const col = getAdminDb().collection(COLLECTIONS.rotasMotorista);
  const [a, b] = await Promise.all([
    col.where("ufOrigem", "==", uf).limit(1000).get(),
    col.where("ufDestino", "==", uf).limit(1000).get(),
  ]);
  return [...new Set([...a.docs, ...b.docs].map((d) => d.data().uid as string))];
}

/** Avisa no celular. Obras genéricas e avisos sem estado não geram notificação. */
export async function notificar(aviso: AvisoRodovia) {
  if (!aviso.uf || aviso.tipo === "obras" || aviso.tipo === "aviso" || aviso.tipo === "liberado") return;
  const uids = await motoristasDoEstado(aviso.uf);
  if (!uids.length) return;
  await avisar(uids, {
    titulo: aviso.tipo === "defesa_civil" ? `Alerta da Defesa Civil (${aviso.uf})` : `${ROTULO_ALERTA[aviso.tipo]} na rodovia (${aviso.uf})`,
    corpo: aviso.titulo,
    href: `/rodovias?uf=${aviso.uf}`,
  });
}

/**
 * Lê as duas primeiras páginas do DNIT, grava os avisos novos e corrige os que
 * o DNIT editou depois de publicar. No máximo uma
 * leitura a cada 15 minutos para o site todo. Devolve quantos avisos novos.
 */
export async function atualizarAvisosDnit(forcar = false): Promise<number> {
  const db = getAdminDb();
  const metaRef = db.collection(META.col).doc(META.id);

  // Reserva a vez: só um servidor lê de cada vez.
  const primeiraVez = await db.runTransaction(async (tx) => {
    const meta = await tx.get(metaRef);
    const ultima = (meta.data()?.lidoEm as Timestamp | undefined)?.toMillis() ?? 0;
    if (!forcar && Date.now() - ultima < INTERVALO_MS) return null;
    tx.set(metaRef, { lidoEm: Timestamp.now() }, { merge: true });
    return !meta.exists;
  });
  if (primeiraVez === null) return 0;

  const paginas = await Promise.all([baixar(PAGINA_DNIT), baixar(`${PAGINA_DNIT}?b_start:int=30`)]);
  const avisos = paginas.flatMap(lerPagina);
  if (!avisos.length) {
    await metaRef.set({ erroEm: Timestamp.now() }, { merge: true });
    return 0;
  }

  const col = db.collection(COLLECTIONS.avisosRodovias);
  const existentes = await db.getAll(...avisos.map((a) => col.doc(a.id)));
  const novos = avisos.filter((_, i) => !existentes[i].exists);
  // O DNIT às vezes edita o mesmo aviso (ex.: um bloqueio total vira pare e siga).
  // Sem isto o portal continuaria mostrando a situação antiga.
  const editados = avisos.filter((a, i) => {
    const antes = existentes[i].data();
    return antes && (antes.titulo !== a.titulo || antes.tipo !== a.tipo);
  });
  if (!novos.length && !editados.length) return 0;

  const lote = db.batch();
  for (const a of editados) {
    lote.update(col.doc(a.id), {
      titulo: a.titulo,
      tipo: a.tipo,
      uf: a.uf,
      rodovias: a.rodovias,
      atualizadoEm: FieldValue.serverTimestamp(),
    });
  }
  for (const a of novos) {
    lote.set(col.doc(a.id), {
      ...a,
      fonte: "DNIT",
      publicadoEm: Timestamp.fromMillis(a.publicadoMs),
      criadoEm: FieldValue.serverTimestamp(),
    });
  }
  await lote.commit();

  // Na primeira leitura tudo é "novo": não manda notificação de aviso antigo.
  if (!primeiraVez) {
    const recentes = novos.filter((a) => Date.now() - a.publicadoMs < 2 * 24 * 3600_000);
    for (const a of recentes.slice(0, 10)) await notificar(a).catch(() => {});
  }
  return novos.length;
}

/** Avisos dos últimos dias e ocorrências ainda ativas, do mais novo para o mais velho. */
export async function listarAvisos(uf?: EstadoUF | null): Promise<AvisoRodovia[]> {
  const col = getAdminDb().collection(COLLECTIONS.avisosRodovias);
  const desde = Timestamp.fromMillis(Date.now() - DIAS_NO_PORTAL * 24 * 3600_000);
  const [recentes, ativos] = await Promise.all([
    col.where("publicadoEm", ">=", desde).orderBy("publicadoEm", "desc").limit(300).get(),
    col.where("ativo", "==", true).limit(200).get(),
  ]);
  const vistos = new Set<string>();
  const agora = Date.now();
  const todos: AvisoRodovia[] = [];
  for (const d of [...ativos.docs, ...recentes.docs]) {
    if (vistos.has(d.id)) continue;
    vistos.add(d.id);
    const x = d.data();
    // Ocorrência da concessionária que já saiu do ar aparece como liberação; alerta vencido some.
    if (x.ativo === false && x.tipo !== "liberado") continue;
    if (typeof x.expiraMs === "number" && x.expiraMs < agora) continue;
    todos.push({
      id: d.id,
      titulo: x.titulo,
      url: x.url,
      uf: x.uf ?? null,
      rodovias: x.rodovias ?? [],
      tipo: x.tipo,
      publicadoMs: x.publicadoMs,
      fonte: x.fonte ?? "DNIT",
      descricao: x.descricao ?? undefined,
      gravidade: x.gravidade ?? undefined,
      expiraMs: x.expiraMs ?? undefined,
      ativo: x.ativo === true,
    });
  }
  todos.sort((a, b) => b.publicadoMs - a.publicadoMs);
  return uf ? todos.filter((a) => a.uf === uf) : todos;
}

let ultimaChamada = 0;

/**
 * Atualiza todas as fontes (DNIT, Motiva Pantanal e Defesa Civil) sem atrasar
 * quem fez o pedido. No máximo uma tentativa por minuto por servidor; cada
 * fonte ainda respeita o próprio intervalo de 15 minutos.
 */
export function varrerAvisosDnit() {
  if (Date.now() - ultimaChamada < 60_000) return Promise.resolve(0);
  ultimaChamada = Date.now();
  return atualizarTodasFontes().then((r) => r.dnit + r.motiva + r.defesaCivil);
}

/** Lê as três fontes, cada uma no seu ritmo. Uma fonte com erro não trava as outras. */
export async function atualizarTodasFontes(forcar = false) {
  const { atualizarMotiva } = await import("./motiva");
  const { atualizarDefesaCivil } = await import("./defesa-civil");
  const seguro = (nome: string, p: Promise<number>) =>
    p.catch((e) => {
      console.error(`Erro ao ler avisos (${nome}):`, e);
      return -1;
    });
  const [dnit, motiva, defesaCivil] = await Promise.all([
    seguro("DNIT", atualizarAvisosDnit(forcar)),
    seguro("Motiva", atualizarMotiva(forcar)),
    // O feed da Defesa Civil (gov.br) não responde a servidores fora do Brasil.
    process.env.VERCEL && process.env.VERCEL_REGION !== "gru1" ? Promise.resolve(0) : seguro("Defesa Civil", atualizarDefesaCivil(forcar)),
  ]);
  return { dnit, motiva, defesaCivil };
}

/**
 * Reserva a vez de uma fonte: devolve null se ela foi lida há menos de 15 min,
 * senão true na primeira leitura de todas e false nas seguintes.
 */
export async function reservarLeitura(metaId: string, forcar = false): Promise<boolean | null> {
  const db = getAdminDb();
  const metaRef = db.collection("config").doc(metaId);
  return db.runTransaction(async (tx) => {
    const meta = await tx.get(metaRef);
    const ultima = (meta.data()?.lidoEm as Timestamp | undefined)?.toMillis() ?? 0;
    if (!forcar && Date.now() - ultima < INTERVALO_MS) return null;
    tx.set(metaRef, { lidoEm: Timestamp.now() }, { merge: true });
    return !meta.exists;
  });
}

/** Hora da última conferência das fontes (a mais recente entre elas). */
export async function ultimaConferencia(): Promise<number | null> {
  const db = getAdminDb();
  const docs = await db.getAll(...["rodovias_dnit", "rodovias_motiva"].map((id) => db.collection("config").doc(id)));
  const ms = docs.map((d) => (d.data()?.lidoEm as Timestamp | undefined)?.toMillis() ?? 0);
  const max = Math.max(...ms);
  return max > 0 ? Math.min(max, Date.now()) : null;
}

/** Fonte que falhou: deixa tentar de novo em cerca de 1 minuto, em vez de 15. */
export async function liberarNovaTentativa(metaId: string, detalhe: string) {
  await getAdminDb()
    .collection("config")
    .doc(metaId)
    .set({ lidoEm: Timestamp.fromMillis(Date.now() - INTERVALO_MS + 60_000), erro: detalhe, erroEm: Timestamp.now() }, { merge: true });
}

export { decodificar, baixar };
