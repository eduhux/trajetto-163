import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { ESTADOS } from "@/types/common";
import { COORDENADAS_CIDADES } from "@/lib/coordenadas-cidades";
import { isPremium } from "@/config/planos";
import { planoEfetivo, paraMs } from "@/lib/assinaturas/vencimento";
import { VEICULOS_DISPONIVEL, CARROCERIAS, MAX_DESTINOS, REGRAS_DISPONIVEL } from "@/config/disponibilidade";
import { contemContato } from "@/lib/moderacao/contato";
import { selosAtivos } from "@/lib/selo/selo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIA = 24 * 60 * 60 * 1000;

async function quem(req: NextRequest) {
  const h = req.headers.get("authorization") ?? "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return null;
  return getAdminAuth().verifyIdToken(t);
}

/**
 * Anúncios de caminhão disponível. Lista os que estão no ar (qualquer conta
 * logada vê) ou, com ?meus=1, os do próprio motorista.
 * Ordem: Motorista Pro primeiro, depois a data de saída mais próxima.
 */
export async function GET(req: NextRequest) {
  const eu = await quem(req).catch(() => null);
  if (!eu) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  const db = getAdminDb();
  const agora = Date.now();

  if (req.nextUrl.searchParams.get("meus") === "1") {
    const snap = await db.collection(COLLECTIONS.disponiveis).where("uid", "==", eu.uid).limit(30).get();
    const meus = snap.docs
      .map((d) => ({ id: d.id, ...formatar(d.data()), noAr: (paraMs(d.data().expiraEm) ?? 0) > agora && d.data().status === "ativo" }))
      .sort((a, b) => b.criadoEm - a.criadoEm);
    return NextResponse.json({ anuncios: meus });
  }

  const snap = await db
    .collection(COLLECTIONS.disponiveis)
    .where("expiraEm", ">", Timestamp.fromMillis(agora))
    .limit(300)
    .get();
  const ativos = snap.docs.filter((d) => d.data().status === "ativo");
  const uids = [...new Set(ativos.map((d) => d.data().uid as string))];
  const [users, motos, selos] = uids.length
    ? await Promise.all([
        db.getAll(...uids.map((u) => db.collection(COLLECTIONS.users).doc(u))),
        db.getAll(...uids.map((u) => db.collection(COLLECTIONS.motoristas).doc(u))),
        selosAtivos(uids),
      ])
    : [[], [], new Set<string>()];
  const porUid = new Map(uids.map((u, i) => [u, { p: users[i]?.data() ?? {}, m: motos[i]?.data() ?? {} }]));

  const anuncios = ativos
    .map((d) => {
      const x = d.data();
      const info = porUid.get(x.uid) ?? { p: {}, m: {} };
      if (info.p.suspenso === true) return null;
      return {
        id: d.id,
        ...formatar(x),
        pro: isPremium(planoEfetivo(info.p)),
        verificado: info.m.verificado === true,
        profissional: selos.has(x.uid),
        nota: Number(info.m.avaliacaoMedia ?? 0),
        avaliacoes: Number(info.m.totalAvaliacoes ?? 0),
        uid: String(x.uid),
        meu: x.uid === eu.uid,
      };
    })
    .filter((a): a is NonNullable<typeof a> => a !== null)
    .sort((a, b) => Number(b.pro) - Number(a.pro) || a.saida.localeCompare(b.saida));

  return NextResponse.json({ anuncios });
}

function formatar(x: FirebaseFirestore.DocumentData) {
  return {
    nome: String(x.nome ?? "Motorista"),
    veiculo: String(x.veiculo ?? ""),
    carroceria: String(x.carroceria ?? ""),
    capacidadeKg: Number(x.capacidadeKg ?? 0),
    ufOrigem: String(x.ufOrigem ?? ""),
    cidadeOrigem: String(x.cidadeOrigem ?? ""),
    destinos: (x.destinos ?? []) as string[],
    qualquerDestino: x.qualquerDestino === true,
    saida: String(x.saida ?? ""),
    observacao: String(x.observacao ?? ""),
    expiraEm: paraMs(x.expiraEm) ?? 0,
    criadoEm: paraMs(x.criadoEm) ?? 0,
  };
}

/** Motorista publica que está com o caminhão vazio. */
export async function POST(req: NextRequest) {
  try {
    const eu = await quem(req);
    if (!eu) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const db = getAdminDb();
    const [perfilSnap, motoSnap] = await Promise.all([
      db.collection(COLLECTIONS.users).doc(eu.uid).get(),
      db.collection(COLLECTIONS.motoristas).doc(eu.uid).get(),
    ]);
    const perfil = perfilSnap.data();
    const moto = motoSnap.data();
    if (!perfil || perfil.tipoConta !== "motorista" || !moto) {
      return NextResponse.json({ erro: "Só motoristas anunciam caminhão disponível." }, { status: 403 });
    }
    if (perfil.suspenso === true) return NextResponse.json({ erro: "Conta suspensa." }, { status: 403 });

    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const ufOrigem = String(b.ufOrigem ?? "");
    const cidadeOrigem = String(b.cidadeOrigem ?? "");
    const qualquerDestino = b.qualquerDestino === true;
    const destinos = Array.isArray(b.destinos)
      ? [...new Set(b.destinos.map(String).filter((u) => (ESTADOS as string[]).includes(u)))]
      : [];
    const carroceria = String(b.carroceria ?? "");
    const veiculo = String(b.veiculo ?? "");
    const toneladas = Number(b.capacidadeT ?? 0);
    const saida = String(b.saida ?? "");
    const observacao = String(b.observacao ?? "").trim().slice(0, 240);

    if (!(ESTADOS as string[]).includes(ufOrigem) || !COORDENADAS_CIDADES[`${ufOrigem}|${cidadeOrigem}`]) {
      return NextResponse.json({ erro: "Escolha a cidade onde o caminhão está." }, { status: 400 });
    }
    if (!qualquerDestino && (destinos.length < 1 || destinos.length > MAX_DESTINOS)) {
      return NextResponse.json({ erro: `Escolha de 1 a ${MAX_DESTINOS} estados de destino, ou "qualquer destino".` }, { status: 400 });
    }
    if (!VEICULOS_DISPONIVEL.some((v) => v.id === veiculo)) {
      return NextResponse.json({ erro: "Escolha o tipo do caminhão." }, { status: 400 });
    }
    if (b.capacidadeT != null && b.capacidadeT !== "" && (!Number.isFinite(toneladas) || toneladas < 0 || toneladas > 80)) {
      return NextResponse.json({ erro: "Capacidade deve ser de 0 a 80 toneladas." }, { status: 400 });
    }
    if (!(CARROCERIAS as readonly string[]).includes(carroceria)) {
      return NextResponse.json({ erro: "Escolha a carroceria." }, { status: 400 });
    }
    const dataSaida = Date.parse(`${saida}T12:00:00-03:00`);
    const hoje = Date.now() - DIA;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(saida) || !Number.isFinite(dataSaida) || dataSaida < hoje || dataSaida > Date.now() + 30 * DIA) {
      return NextResponse.json({ erro: "A data de saída deve ser de hoje até 30 dias." }, { status: 400 });
    }
    if (observacao && contemContato(observacao)) {
      return NextResponse.json({ erro: "Não coloque telefone no texto. As empresas te chamam pelo botão do WhatsApp." }, { status: 400 });
    }

    const pro = isPremium(planoEfetivo(perfil));
    const regras = pro ? REGRAS_DISPONIVEL.pro : REGRAS_DISPONIVEL.gratuito;
    const agora = Date.now();
    const meus = await db.collection(COLLECTIONS.disponiveis).where("uid", "==", eu.uid).limit(30).get();
    const noAr = meus.docs.filter((d) => d.data().status === "ativo" && (paraMs(d.data().expiraEm) ?? 0) > agora);
    if (noAr.length >= regras.ativos) {
      return NextResponse.json(
        {
          erro: pro
            ? `Você já tem ${regras.ativos} anúncios no ar. Tire um antes de publicar outro.`
            : "No plano gratuito você tem 1 anúncio no ar por vez. Tire o atual ou assine o Motorista Pro para ter até 3.",
        },
        { status: 400 },
      );
    }

    // Fica no ar pelos dias do plano, e nunca menos que até o dia seguinte à saída.
    const expira = Math.max(agora + regras.dias * DIA, dataSaida + DIA);
    const ref = await db.collection(COLLECTIONS.disponiveis).add({
      uid: eu.uid,
      nome: perfil.nomeCompleto ?? "Motorista",
      veiculo,
      capacidadeKg: toneladas > 0 ? Math.round(toneladas * 1000) : Number(moto.capacidadeCargaKg ?? 0),
      carroceria,
      ufOrigem,
      cidadeOrigem,
      destinos: qualquerDestino ? [] : destinos,
      qualquerDestino,
      saida,
      observacao,
      status: "ativo",
      contatos: 0,
      expiraEm: Timestamp.fromMillis(expira),
      criadoEm: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ ok: true, id: ref.id, expiraEm: expira });
  } catch (e) {
    console.error("Erro disponivel POST:", e);
    return NextResponse.json({ erro: "Não foi possível publicar." }, { status: 500 });
  }
}

/** Motorista tira o próprio anúncio do ar. */
export async function DELETE(req: NextRequest) {
  const eu = await quem(req).catch(() => null);
  if (!eu) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const ref = getAdminDb().collection(COLLECTIONS.disponiveis).doc(id || "-");
  const x = (await ref.get()).data();
  if (!x || x.uid !== eu.uid) return NextResponse.json({ erro: "Anúncio não encontrado." }, { status: 404 });
  await ref.update({ status: "removido" });
  return NextResponse.json({ ok: true });
}
