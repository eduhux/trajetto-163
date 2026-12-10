import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { criarPreapproval } from "@/lib/mercadopago/client";
import { precoDoPlano, rotuloDoPlano } from "@/config/planos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLANOS_VALIDOS = ["premium_mensal", "premium_anual"] as const;
type PlanoPago = (typeof PLANOS_VALIDOS)[number];

export async function POST(req: NextRequest) {
  try {
    // 1) Autentica o usuario pelo ID token enviado pelo cliente.
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) {
      return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    }
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const uid = decoded.uid;
    const email = decoded.email;
    if (!email) {
      return NextResponse.json({ erro: "Conta sem e-mail." }, { status: 400 });
    }

    // 2) Valida o plano solicitado.
    const { plano } = (await req.json()) as { plano?: string };
    if (!plano || !PLANOS_VALIDOS.includes(plano as PlanoPago)) {
      return NextResponse.json({ erro: "Plano inválido." }, { status: 400 });
    }
    // O preço depende do lado: motorista ou empresa.
    const perfil = (await getAdminDb().collection(COLLECTIONS.users).doc(uid).get()).data() ?? {};
    const tipo = perfil.tipoConta === "motorista" ? "motorista" : "cliente";
    const valor = precoDoPlano(plano, tipo);

    // 3) Cria a assinatura no Mercado Pago.
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    const pre = await criarPreapproval({
      reason: `Trajjeto 163 ${rotuloDoPlano(plano, tipo)}`,
      externalReference: `${uid}|${plano}`,
      payerEmail: email,
      autoRecurring: {
        frequency: plano === "premium_anual" ? 12 : 1,
        frequency_type: "months",
        transaction_amount: valor,
        currency_id: "BRL",
      },
      backUrl: `${appUrl}/assinatura/retorno`,
    });

    if (!pre.init_point) {
      return NextResponse.json(
        { erro: "Mercado Pago não retornou o link de pagamento." },
        { status: 502 },
      );
    }
    return NextResponse.json({ initPoint: pre.init_point });
  } catch (e) {
    console.error("Erro ao criar assinatura:", e);
    return NextResponse.json(
      { erro: "Não foi possível iniciar a assinatura." },
      { status: 500 },
    );
  }
}
