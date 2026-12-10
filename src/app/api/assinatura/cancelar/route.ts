import { NextRequest, NextResponse } from "next/server";
import { sincronizarDestaque } from "@/lib/fretes/sincronizar-destaque";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { cancelarPreapproval } from "@/lib/mercadopago/client";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { paraMs } from "@/lib/assinaturas/vencimento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    // 1) Autentica o usuario.
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) {
      return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    }
    const { uid } = await getAdminAuth().verifyIdToken(idToken);

    // 2) Acha a assinatura ativa do usuario (sem indice composto: filtra por uid).
    const db = getAdminDb();
    const snap = await db
      .collection(COLLECTIONS.assinaturas)
      .where("uid", "==", uid)
      .get();
    const ativa = snap.docs.find((d) => d.data().status === "ativa");
    if (!ativa) {
      return NextResponse.json(
        { erro: "Nenhuma assinatura ativa encontrada." },
        { status: 400 },
      );
    }

    // 3) Cancela no Mercado Pago (id do doc = id do preapproval).
    await cancelarPreapproval(ativa.id);

    // 4) Atualiza o Firestore imediatamente (o webhook tambem confirmara).
    await ativa.ref.set(
      {
        status: "cancelada",
        canceladaEm: FieldValue.serverTimestamp(),
        atualizadoEm: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    // O periodo ja pago continua valendo; a conferencia diaria rebaixa depois.
    const userRef = db.collection(COLLECTIONS.users).doc(uid);
    const expira = paraMs((await userRef.get()).data()?.planoExpiraEm);
    const valeAte = expira && expira > Date.now() ? expira : null;
    if (valeAte) {
      await userRef.set(
        { planoCancelado: true, atualizadoEm: FieldValue.serverTimestamp() },
        { merge: true },
      );
    } else {
      await userRef.set(
        {
          plano: "gratuito",
          planoExpiraEm: null,
          planoCancelado: false,
          atualizadoEm: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      await sincronizarDestaque(uid, false);
    }

    return NextResponse.json({ ok: true, valeAte });
  } catch (e) {
    console.error("Erro ao cancelar assinatura:", e);
    return NextResponse.json(
      { erro: "Não foi possível cancelar a assinatura." },
      { status: 500 },
    );
  }
}
