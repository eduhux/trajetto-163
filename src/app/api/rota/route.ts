import { ESTADOS } from "@/types/common";
import { NextRequest, NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { COORDENADAS_CIDADES } from "@/lib/coordenadas-cidades";
import { EIXOS, type Eixos } from "@/config/custos-viagem";
import { codificarPolyline, decodificarPolyline } from "@/lib/rotas/polyline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Viagem longa sai em vários trechos: dá tempo para todos responderem.
export const maxDuration = 60;

/**
 * Roteador gratuito do Valhalla, mantido pela FOSSGIS sobre dados do
 * OpenStreetMap. Calcula rota de caminhão, sem chave e sem cartão.
 * Cada rota fica guardada no Firestore para não repetir a consulta.
 */
const VALHALLA = "https://valhalla1.openstreetmap.de/route";
const CACHE = "rotas_cache";
const TRACE = "https://valhalla1.openstreetmap.de/trace_attributes";

export interface Praca {
  lat: number;
  lon: number;
  rodovia: string;
  /** "cabine" = praça tradicional; "portico" = cobrança automática (free flow). */
  tipo: "cabine" | "portico";
}

/** Distância aproximada em km entre dois pontos. */
function distanciaKm(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180;
  const x = (b[1] - a[1]) * r * Math.cos(((a[0] + b[0]) / 2) * r);
  const y = (b[0] - a[0]) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}

/**
 * Praças de pedágio que a rota atravessa, pelo mapa do OpenStreetMap.
 * Duas marcações a menos de 2 km uma da outra contam como a mesma praça.
 */
async function pracasNaRota(shape: string, pontos: [number, number][]): Promise<Praca[] | null> {
  try {
    const res = await fetch(TRACE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Trajjeto163/1.0 (trajjeto163@gmail.com)",
      },
      body: JSON.stringify({
        encoded_polyline: shape,
        shape_match: "edge_walk",
        costing: "truck",
        filters: {
          attributes: ["node.type", "edge.names", "edge.end_shape_index"],
          action: "include",
        },
      }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    const arestas: { names?: string[]; end_shape_index?: number; end_node?: { type?: string } }[] =
      json?.edges ?? [];

    const pracas: Praca[] = [];
    for (const e of arestas) {
      const t = e.end_node?.type;
      if (t !== "toll_booth" && t !== "toll_gantry") continue;
      const p = pontos[Math.min(e.end_shape_index ?? 0, pontos.length - 1)];
      if (!p) continue;
      const anterior = pracas[pracas.length - 1];
      if (anterior && distanciaKm([anterior.lat, anterior.lon], p) < 2) continue;
      const nomes = (e.names ?? []).map((n) => n.trim());
      pracas.push({
        lat: Math.round(p[0] * 1e5) / 1e5,
        lon: Math.round(p[1] * 1e5) / 1e5,
        rodovia: nomes.find((n) => /^rodovia/i.test(n)) ?? nomes[0] ?? "Rodovia",
        tipo: t === "toll_gantry" ? "portico" : "cabine",
      });
    }
    return pracas;
  } catch {
    return null;
  }
}
const VALIDADE_MS = 30 * 24 * 60 * 60 * 1000;

interface Ponto {
  uf: string;
  cidade: string;
}

function lerPonto(v: unknown): Ponto | null {
  const p = v as Partial<Ponto> | null;
  if (!p || typeof p.uf !== "string" || !(ESTADOS as string[]).includes(p.uf) || typeof p.cidade !== "string") return null;
  return { uf: p.uf, cidade: p.cidade.slice(0, 80) };
}

function chaveCache(a: Ponto, b: Ponto, eixos: number) {
  const limpa = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
  return `${a.uf}-${limpa(a.cidade)}__${b.uf}-${limpa(b.cidade)}__${eixos}`;
}

/** O servidor gratuito recusa trajetos acima de 1.500 km: viagens longas vão em trechos. */
const KM_POR_TRECHO = 750;
const FATOR_ESTRADA = 1.35;

/** Cidade mais perto de um ponto (para servir de parada entre trechos). */
function cidadeMaisPerto(p: [number, number]): [number, number] {
  let melhor: [number, number] = p;
  let menor = Infinity;
  for (const c of Object.values(COORDENADAS_CIDADES)) {
    const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2;
    if (d < menor) {
      menor = d;
      melhor = c;
    }
  }
  return melhor;
}

/** Pontos de parada: origem, cidades no meio do caminho e destino. */
function paradas(a: [number, number], b: [number, number]): [number, number][] {
  const n = Math.ceil((distanciaKm(a, b) * FATOR_ESTRADA) / KM_POR_TRECHO);
  if (n <= 1) return [a, b];
  const meio: [number, number][] = [];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    meio.push(cidadeMaisPerto([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
  }
  return [a, ...meio, b];
}

interface Trecho {
  km: number;
  segundos: number;
  pedagio: boolean;
  shape: string;
}

async function pedirTrecho(a: [number, number], b: [number, number], eixos: number): Promise<Trecho | "longe" | null> {
  const consulta = {
    locations: [
      { lat: a[0], lon: a[1] },
      { lat: b[0], lon: b[1] },
    ],
    costing: "truck",
    costing_options: { truck: { axle_count: eixos } },
    units: "kilometers",
    directions_type: "none",
  };
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try {
      const res = await fetch(`${VALHALLA}?json=${encodeURIComponent(JSON.stringify(consulta))}`, {
        headers: { "User-Agent": "Trajjeto163/1.0 (trajjeto163@gmail.com)" },
        signal: AbortSignal.timeout(20000),
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (json?.error_code === 154) return "longe";
      const resumo = json?.trip?.summary;
      const shape = json?.trip?.legs?.[0]?.shape;
      if (res.ok && resumo && typeof shape === "string") {
        return { km: Number(resumo.length), segundos: Number(resumo.time), pedagio: !!resumo.has_toll, shape };
      }
      if (res.status >= 400 && res.status < 500 && res.status !== 429) return null;
    } catch {
      // tenta mais uma vez
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  return null;
}

/** Junta os trechos numa rota só; afina o desenho quando fica muito longo. */
function juntar(pontosDosTrechos: [number, number][][]): [number, number][] {
  const todos: [number, number][] = [];
  pontosDosTrechos.forEach((pts, i) => todos.push(...(i ? pts.slice(1) : pts)));
  const MAX = 12000;
  if (todos.length <= MAX) return todos;
  const passo = Math.ceil(todos.length / MAX);
  const fino = todos.filter((_, i) => i % passo === 0);
  fino.push(todos[todos.length - 1]);
  return fino;
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const decoded = await getAdminAuth().verifyIdToken(idToken);

    const db = getAdminDb();
    const perfil = await db.collection(COLLECTIONS.users).doc(decoded.uid).get();
    // Liberado para todas as contas ativas (o plano gratuito inclui).
    if (!perfil.exists || perfil.data()?.suspenso === true) {
      return NextResponse.json({ erro: "Conta indisponível." }, { status: 403 });
    }

    const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const origem = lerPonto(corpo?.origem);
    const destino = lerPonto(corpo?.destino);
    const eixos = Number(corpo?.eixos) as Eixos;
    if (!origem || !destino || !EIXOS.includes(eixos)) {
      return NextResponse.json({ erro: "Escolha origem, destino e eixos." }, { status: 400 });
    }

    const a = COORDENADAS_CIDADES[`${origem.uf}|${origem.cidade}`];
    const b = COORDENADAS_CIDADES[`${destino.uf}|${destino.cidade}`];
    if (!a || !b) {
      return NextResponse.json({ erro: "Cidade não encontrada." }, { status: 400 });
    }

    // 1) Já calculamos essa rota antes?
    const ref = db.collection(CACHE).doc(chaveCache(origem, destino, eixos));
    const salvo = await ref.get();
    const dados = salvo.data();
    if (
      dados &&
      Array.isArray(dados.pracas) &&
      dados.criadoEm instanceof Timestamp &&
      Date.now() - dados.criadoEm.toMillis() < VALIDADE_MS
    ) {
      return NextResponse.json({
        km: dados.km,
        horas: dados.horas,
        temPedagio: dados.temPedagio,
        shape: dados.shape,
        pracas: dados.pracas,
        pracasContadas: true,
        origem: a,
        destino: b,
      });
    }

    // 2) Pede ao roteador uma rota de caminhão (em trechos, se for longe).
    let pontosParada = paradas(a, b);
    let trechos: Trecho[] = [];
    for (let rodada = 0; rodada < 2; rodada++) {
      trechos = [];
      let longe = false;
      for (let i = 0; i < pontosParada.length - 1; i++) {
        const t = await pedirTrecho(pontosParada[i], pontosParada[i + 1], eixos);
        if (t === "longe") {
          longe = true;
          break;
        }
        if (!t) {
          return NextResponse.json(
            { erro: "O serviço de rotas não respondeu agora. Tente de novo em instantes." },
            { status: 502 },
          );
        }
        trechos.push(t);
      }
      if (!longe) break;
      // Estrada mais longa que o previsto: divide em mais trechos.
      const n = pontosParada.length * 2 - 1;
      pontosParada = [a];
      for (let i = 1; i < n; i++) {
        const t = i / n;
        pontosParada.push(cidadeMaisPerto([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
      }
      pontosParada.push(b);
      trechos = [];
    }
    if (!trechos.length) {
      return NextResponse.json({ erro: "Não encontramos rota entre essas cidades." }, { status: 404 });
    }

    // 3) Quais praças de pedágio ficam no caminho (trecho por trecho).
    const pontosTrechos = trechos.map((t) => decodificarPolyline(t.shape));
    let pracas: Praca[] | null = [];
    for (let i = 0; i < trechos.length; i++) {
      if (!trechos[i].pedagio) continue;
      let p = await pracasNaRota(trechos[i].shape, pontosTrechos[i]);
      if (p === null && trechos[i].km > 900) {
        // O traçado de pedágio aceita até 1.000 km: confere em duas metades.
        const pts = pontosTrechos[i];
        const m = Math.floor(pts.length / 2);
        const metades = [pts.slice(0, m + 1), pts.slice(m)];
        const r = await Promise.all(metades.map((h) => pracasNaRota(codificarPolyline(h), h)));
        p = r.includes(null) ? null : r.flatMap((x) => x ?? []);
      }
      if (p === null) {
        pracas = null;
        break;
      }
      pracas.push(...p);
    }
    const shape = trechos.length === 1 ? trechos[0].shape : codificarPolyline(juntar(pontosTrechos));
    const resumo = {
      length: trechos.reduce((s, t) => s + t.km, 0),
      time: trechos.reduce((s, t) => s + t.segundos, 0),
      has_toll: trechos.some((t) => t.pedagio),
    };

    const rota = {
      km: Math.round(Number(resumo.length) * 10) / 10,
      horas: Math.round((Number(resumo.time) / 3600) * 10) / 10,
      temPedagio: !!resumo.has_toll,
      shape,
      pracas: pracas ?? [],
    };
    // Só guarda quando as praças vieram certas; se falharam, tenta de novo na próxima.
    if (pracas !== null) {
      await ref.set({ ...rota, criadoEm: Timestamp.now() }).catch(() => undefined);
    }

    return NextResponse.json({ ...rota, pracasContadas: pracas !== null, origem: a, destino: b });
  } catch (e) {
    console.error("[rota]", e);
    return NextResponse.json({ erro: "Não foi possível calcular a rota." }, { status: 500 });
  }
}
