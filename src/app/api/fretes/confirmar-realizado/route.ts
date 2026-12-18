import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * O motorista confirma (ou recusa) um frete que a empresa finalizou em nome
 * dele. Confirmado: a viagem e a nota entram no perfil. Recusado: o frete
 * deixa de aparecer no histórico dele e a nota é descartada.
 */
export async function POST(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const { uid } = await getAdminAuth().verifyIdToken(t);
    const body = (await req.json().catch(() => ({}))) as { freteId?: string; aceitar?: boolean };
    const freteId = String(body.freteId ?? "");
    if (!freteId) return NextResponse.json({ erro: "Frete inválido." }, { status: 400 });

    const db = getAdminDb();
    const freteRef = db.collection(COLLECTIONS.fretes).doc(freteId);
    const avaliacaoRef = db.collection(COLLECTIONS.avaliacoes).doc(freteId);
    const motoristaRef = db.collection(COLLECTIONS.motoristas).doc(uid);

    await db.runTransaction(async (tx) => {
      const [freteSnap, avaliacaoSnap, motoristaSnap] = await Promise.all([
        tx.get(freteRef),
        tx.get(avaliacaoRef),
        tx.get(motoristaRef),
      ]);
      const frete = freteSnap.data();
      if (!frete || frete.motoristaUid !== uid) throw new Error("NAO_E_SEU");
      if (frete.confirmacaoMotorista !== "pendente") throw new Error("JA_RESPONDIDO");

      if (!body.aceitar) {
        tx.update(freteRef, {
          motoristaUid: null,
          confirmacaoMotorista: "recusada",
          recusadoPor: uid,
          atualizadoEm: FieldValue.serverTimestamp(),
        });
        if (avaliacaoSnap.exists) tx.delete(avaliacaoRef);
        return;
      }

      tx.update(freteRef, { confirmacaoMotorista: "confirmada", atualizadoEm: FieldValue.serverTimestamp() });
      if (motoristaSnap.exists) {
        const m = motoristaSnap.data()!;
        const novo: Record<string, unknown> = {
          totalFretesRealizados: Number(m.totalFretesRealizados ?? 0) + 1,
          atualizadoEm: FieldValue.serverTimestamp(),
        };
        const av = avaliacaoSnap.data();
        if (av && av.pendenteConfirmacao) {
          const total = Number(m.totalAvaliacoes ?? 0);
          const media = Number(m.avaliacaoMedia ?? 0);
          novo.totalAvaliacoes = total + 1;
          novo.avaliacaoMedia = Math.round(((media * total + Number(av.nota)) / (total + 1)) * 100) / 100;
          tx.update(avaliacaoRef, { pendenteConfirmacao: false, atualizadoEm: FieldValue.serverTimestamp() });
        }
        tx.update(motoristaRef, novo);
      }
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "NAO_E_SEU") return NextResponse.json({ erro: "Este frete não está no seu nome." }, { status: 403 });
    if (msg === "JA_RESPONDIDO") return NextResponse.json({ erro: "Você já respondeu sobre este frete." }, { status: 409 });
    console.error("Erro ao confirmar frete:", e);
    return NextResponse.json({ erro: "Não foi possível salvar." }, { status: 500 });
  }
}
