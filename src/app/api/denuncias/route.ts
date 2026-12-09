import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { MOTIVOS_DENUNCIA } from "@/config/denuncias";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMITE_POR_DIA = 10;

/** Usuário logado denuncia um frete ou outro usuário. Vai para a fila do admin. */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) return NextResponse.json({ erro: "Entre na sua conta." }, { status: 401 });
    const { uid } = await getAdminAuth().verifyIdToken(idToken);

    const body = (await req.json()) as {
      tipo?: string;
      alvoId?: string;
      motivo?: string;
      detalhe?: string;
    };
    const tipo = body.tipo === "frete" ? "frete" : body.tipo === "usuario" ? "usuario" : null;
    const alvoId = (body.alvoId ?? "").trim();
    const motivo = MOTIVOS_DENUNCIA.find((m) => m === body.motivo);
    const detalhe = (body.detalhe ?? "").trim().slice(0, 600);
    if (!tipo || !alvoId || !motivo) {
      return NextResponse.json({ erro: "Escolha o motivo da denúncia." }, { status: 400 });
    }
    if (tipo === "usuario" && alvoId === uid) {
      return NextResponse.json({ erro: "Você não pode denunciar a si mesmo." }, { status: 400 });
    }

    const db = getAdminDb();

    // Evita abuso: no máximo 10 denúncias por dia por pessoa.
    const ontem = Date.now() - 24 * 60 * 60 * 1000;
    const minhas = await db
      .collection(COLLECTIONS.denuncias)
      .where("autorUid", "==", uid)
      .limit(50)
      .get();
    const hoje = minhas.docs.filter(
      (d) => ((d.data().criadoEm as Timestamp | undefined)?.toMillis?.() ?? 0) > ontem,
    ).length;
    if (hoje >= LIMITE_POR_DIA) {
      return NextResponse.json(
        { erro: "Você já enviou muitas denúncias hoje. Tente amanhã." },
        { status: 429 },
      );
    }

    // Nome do alvo, para o admin reconhecer sem abrir outra tela.
    let alvoNome = "";
    if (tipo === "frete") {
      const f = (await db.collection(COLLECTIONS.fretes).doc(alvoId).get()).data();
      if (!f) return NextResponse.json({ erro: "Frete não encontrado." }, { status: 404 });
      alvoNome = `${f.cidadeOrigem}/${f.estadoOrigem} → ${f.cidadeDestino}/${f.estadoDestino} · ${f.clienteNome ?? ""}`;
    } else {
      const u = (await db.collection(COLLECTIONS.users).doc(alvoId).get()).data();
      if (!u) return NextResponse.json({ erro: "Usuário não encontrado." }, { status: 404 });
      alvoNome = u.nomeCompleto ?? "Usuário";
    }
    const autor = (await db.collection(COLLECTIONS.users).doc(uid).get()).data();

    await db.collection(COLLECTIONS.denuncias).add({
      tipo,
      alvoId,
      alvoNome,
      motivo,
      detalhe,
      autorUid: uid,
      autorNome: autor?.nomeCompleto ?? "Usuário",
      status: "aberta",
      criadoEm: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Erro denuncia:", e);
    return NextResponse.json({ erro: "Não foi possível enviar a denúncia." }, { status: 500 });
  }
}
