import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { criarPreferencia } from "@/lib/mercadopago/client";
import { IMPULSO } from "@/config/planos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Impulso avulso de um frete: quem anunciou paga uma vez (cartão ou boleto, no
 * Mercado Pago) e o frete fica no topo por alguns dias, com aviso de frete
 * urgente para os motoristas da rota. O destaque só liga quando o pagamento
 * é aprovado (webhook).
 */
export async function POST(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const decoded = await getAdminAuth().verifyIdToken(t);
    if (!decoded.email) return NextResponse.json({ erro: "Conta sem e-mail." }, { status: 400 });

    const { freteId } = (await req.json().catch(() => ({}))) as { freteId?: string };
    if (!freteId || freteId.length > 64) return NextResponse.json({ erro: "Frete inválido." }, { status: 400 });

    const db = getAdminDb();
    const frete = (await db.collection(COLLECTIONS.fretes).doc(freteId).get()).data();
    if (!frete) return NextResponse.json({ erro: "Frete não encontrado." }, { status: 404 });
    if (frete.clienteUid !== decoded.uid) return NextResponse.json({ erro: "Acesso negado." }, { status: 403 });
    if (frete.status !== "ativo") return NextResponse.json({ erro: "Só dá para impulsionar frete ativo." }, { status: 400 });
    if (frete.destaque) {
      return NextResponse.json({ erro: "Este frete já está em destaque pelo seu plano Pro." }, { status: 400 });
    }

    const pagamento = db.collection(COLLECTIONS.pagamentos).doc();
    await pagamento.set({
      tipo: "impulso",
      uid: decoded.uid,
      freteId,
      valor: IMPULSO.preco,
      dias: IMPULSO.dias,
      status: "criado",
      criadoEm: FieldValue.serverTimestamp(),
    });

    const app = process.env.NEXT_PUBLIC_APP_URL ?? "https://trajjeto163.com.br";
    const pref = await criarPreferencia({
      titulo: `Impulso de frete: ${frete.cidadeOrigem} → ${frete.cidadeDestino} (${IMPULSO.dias} dias)`,
      valor: IMPULSO.preco,
      externalReference: `impulso|${pagamento.id}`,
      payerEmail: decoded.email,
      notificationUrl: `${app}/api/webhooks/mercadopago?source_news=webhooks`,
      voltar: `${app}/meus-fretes?impulso=${freteId}`,
    });
    if (!pref.init_point) {
      return NextResponse.json({ erro: "Mercado Pago não retornou o link de pagamento." }, { status: 502 });
    }
    await pagamento.update({ mpPreferenciaId: pref.id });
    return NextResponse.json({ initPoint: pref.init_point });
  } catch (e) {
    console.error("Erro impulso:", e);
    return NextResponse.json({ erro: "Não foi possível iniciar o pagamento." }, { status: 500 });
  }
}
