import { NextRequest, NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { isPremium } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import { COORDENADAS_CIDADES } from "@/lib/coordenadas-cidades";
import { EIXOS, type Eixos } from "@/config/custos-viagem";
import { decodificarPolyline } from "@/lib/rotas/polyline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  if (!p || typeof p.uf !== "string" || !["MS", "MT", "SP", "MG"].includes(p.uf) || typeof p.cidade !== "string") return null;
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

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const decoded = await getAdminAuth().verifyIdToken(idToken);

    const db = getAdminDb();
    const perfil = await db.collection(COLLECTIONS.users).doc(decoded.uid).get();
    if (!perfil.exists || !isPremium(planoEfetivo(perfil.data() ?? {}))) {
      return NextResponse.json(
        { erro: "O Custo da viagem é exclusivo do plano Premium.", motivo: "premium" },
        { status: 403 },
      );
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

    // 2) Pede ao roteador uma rota de caminhão.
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
    const res = await fetch(`${VALHALLA}?json=${encodeURIComponent(JSON.stringify(consulta))}`, {
      headers: { "User-Agent": "Trajjeto163/1.0 (trajjeto163@gmail.com)" },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(
        { erro: "O serviço de rotas não respondeu agora. Tente de novo em instantes." },
        { status: 502 },
      );
    }
    const json = await res.json();
    const resumo = json?.trip?.summary;
    const shape = json?.trip?.legs?.[0]?.shape;
    if (!resumo || typeof shape !== "string") {
      return NextResponse.json({ erro: "Não encontramos rota entre essas cidades." }, { status: 404 });
    }

    // 3) Quais praças de pedágio ficam no caminho.
    const pracas = resumo.has_toll ? await pracasNaRota(shape, decodificarPolyline(shape)) : [];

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
