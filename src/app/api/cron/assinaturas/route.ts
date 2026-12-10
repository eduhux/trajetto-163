import { NextRequest, NextResponse } from "next/server";
import { sincronizarDestaque } from "@/lib/fretes/sincronizar-destaque";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { buscarPreapproval } from "@/lib/mercadopago/client";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { paraMs, planoVencido } from "@/lib/assinaturas/vencimento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Conferencia diaria das contas Premium (agendada no vercel.json).
 *
 * 1) Pergunta ao Mercado Pago o status real de cada assinatura ativa, para nao
 *    depender so do webhook.
 * 2) Quem passou da data paga (ou da tolerancia, se a cobranca nao caiu)
 *    volta para o plano Gratuito.
 */
export async function GET(req: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) {
    return NextResponse.json({ erro: "CRON_SECRET não configurado." }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const db = getAdminDb();
  const resumo = { conferidos: 0, renovados: 0, cancelados: 0, rebaixados: 0, erros: 0 };

  const premium = await db.collection(COLLECTIONS.users).where("plano", "!=", "gratuito").get();

  for (const userDoc of premium.docs) {
    resumo.conferidos++;
    const uid = userDoc.id;
    const dados = { ...userDoc.data() } as {
      plano?: string;
      planoExpiraEm?: unknown;
      planoCancelado?: boolean;
    };

    try {
      // 1) Confere a assinatura ativa no Mercado Pago.
      const assinaturas = await db
        .collection(COLLECTIONS.assinaturas)
        .where("uid", "==", uid)
        .get();
      const ativa = assinaturas.docs.find((d) => d.data().status === "ativa");

      if (ativa && !dados.planoCancelado) {
        // Se o Mercado Pago nao responder, segue com a data que ja temos.
        const pre = await buscarPreapproval(ativa.id).catch((e) => {
          resumo.erros++;
          console.error("Cron assinaturas: Mercado Pago nao respondeu", ativa.id, e);
          return null;
        });
        if (pre?.status === "authorized" && pre.next_payment_date) {
          const novaData = new Date(pre.next_payment_date).getTime();
          if (novaData > (paraMs(dados.planoExpiraEm) ?? 0)) {
            dados.planoExpiraEm = novaData;
            await userDoc.ref.update({
              planoExpiraEm: Timestamp.fromMillis(novaData),
              atualizadoEm: FieldValue.serverTimestamp(),
            });
            await ativa.ref.set(
              { proximaCobrancaEm: Timestamp.fromMillis(novaData), atualizadoEm: FieldValue.serverTimestamp() },
              { merge: true },
            );
            resumo.renovados++;
          }
        } else if (pre && (pre.status === "cancelled" || pre.status === "paused")) {
          // O aviso do Mercado Pago se perdeu: registra o cancelamento agora.
          dados.planoCancelado = true;
          await userDoc.ref.update({
            planoCancelado: true,
            atualizadoEm: FieldValue.serverTimestamp(),
          });
          await ativa.ref.set(
            {
              status: pre.status === "paused" ? "pausada" : "cancelada",
              canceladaEm: FieldValue.serverTimestamp(),
              atualizadoEm: FieldValue.serverTimestamp(),
            },
            { merge: true },
          );
          resumo.cancelados++;
        }
      }

      // 2) Venceu? Volta para o Gratuito.
      if (planoVencido(dados)) {
        await userDoc.ref.update({
          plano: "gratuito",
          planoExpiraEm: null,
          planoCancelado: false,
          atualizadoEm: FieldValue.serverTimestamp(),
        });
        await sincronizarDestaque(uid, false);
        resumo.rebaixados++;
      }
    } catch (e) {
      resumo.erros++;
      console.error("Cron assinaturas: falha no usuario", uid, e);
    }
  }

  console.log("Cron assinaturas:", JSON.stringify(resumo));
  return NextResponse.json({ ok: true, ...resumo });
}
