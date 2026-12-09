import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { ETAPAS, type EtapaEntrega } from "@/lib/entregas/etapas";
import { paraMs } from "@/lib/assinaturas/vencimento";
import { avisar } from "@/lib/alertas/enviar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Confere quem chama e devolve conversa, frete e papel (motorista ou cliente). */
async function contexto(req: NextRequest, conversaId: string) {
  const authHeader = req.headers.get("authorization") ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) return { erro: "Não autenticado.", status: 401 } as const;
  const { uid } = await getAdminAuth().verifyIdToken(idToken);
  const db = getAdminDb();
  const conv = (await db.collection(COLLECTIONS.conversas).doc(conversaId).get()).data();
  if (!conv || !(conv.participantes ?? []).includes(uid) || !conv.freteId) {
    return { erro: "Conversa inválida.", status: 403 } as const;
  }
  const freteRef = db.collection(COLLECTIONS.fretes).doc(conv.freteId);
  const frete = (await freteRef.get()).data();
  if (!frete) return { erro: "Frete não encontrado.", status: 404 } as const;
  const papel = frete.clienteUid === uid ? "cliente" : "motorista";
  return { db, uid, conv, freteId: conv.freteId as string, frete, papel } as const;
}

function resposta(d: FirebaseFirestore.DocumentData | undefined, freteId: string, souDaEntrega: boolean) {
  if (!d) return { entrega: null };
  const etapas: Record<string, number> = {};
  for (const e of ETAPAS) {
    const v = paraMs(d[e.id]);
    if (v) etapas[e.id] = v;
  }
  return {
    entrega: {
      motoristaUid: d.motoristaUid,
      motoristaNome: d.motoristaNome,
      etapas,
      link: souDaEntrega ? `/acompanhar/${freteId}?t=${d.token}` : null,
    },
  };
}

/** Situação da entrega do frete desta conversa. */
export async function GET(req: NextRequest) {
  try {
    const conversaId = req.nextUrl.searchParams.get("conversaId") ?? "";
    const c = await contexto(req, conversaId);
    if ("erro" in c) return NextResponse.json({ erro: c.erro }, { status: c.status });
    const d = (await c.db.collection(COLLECTIONS.entregas).doc(c.freteId).get()).data();
    // A entrega é de um motorista só; outro motorista não vê a de ninguém.
    if (d && c.papel === "motorista" && d.motoristaUid !== c.uid) {
      return NextResponse.json({ entrega: null, outroMotorista: true });
    }
    return NextResponse.json(resposta(d, c.freteId, true));
  } catch (e) {
    console.error("Erro entrega GET:", e);
    return NextResponse.json({ erro: "Falha ao carregar." }, { status: 500 });
  }
}

/** Motorista marca uma etapa: carregado, em viagem ou entregue. */
export async function POST(req: NextRequest) {
  try {
    const { conversaId, etapa } = (await req.json().catch(() => ({}))) as {
      conversaId?: string;
      etapa?: EtapaEntrega;
    };
    const c = await contexto(req, conversaId ?? "");
    if ("erro" in c) return NextResponse.json({ erro: c.erro }, { status: c.status });
    if (c.papel !== "motorista") {
      return NextResponse.json({ erro: "Só o motorista marca as etapas." }, { status: 403 });
    }
    const idx = ETAPAS.findIndex((e) => e.id === etapa);
    if (idx < 0) return NextResponse.json({ erro: "Etapa inválida." }, { status: 400 });

    const ref = c.db.collection(COLLECTIONS.entregas).doc(c.freteId);
    const atual = (await ref.get()).data();
    if (atual && atual.motoristaUid !== c.uid) {
      return NextResponse.json({ erro: "Este frete já está com outro motorista." }, { status: 409 });
    }
    if (!atual && c.frete.status !== "ativo") {
      return NextResponse.json({ erro: "Este frete não está mais ativo." }, { status: 400 });
    }
    // Não pula etapa: precisa ter marcado a anterior.
    if (idx > 0 && !atual?.[ETAPAS[idx - 1].id]) {
      return NextResponse.json({ erro: `Marque "${ETAPAS[idx - 1].rotulo}" antes.` }, { status: 400 });
    }

    const [perfil, moto] = await Promise.all([
      c.db.collection(COLLECTIONS.users).doc(c.uid).get(),
      c.db.collection(COLLECTIONS.motoristas).doc(c.uid).get(),
    ]);
    await ref.set(
      {
        freteId: c.freteId,
        clienteUid: c.frete.clienteUid,
        motoristaUid: c.uid,
        motoristaNome: perfil.data()?.nomeCompleto ?? "Motorista",
        placa: moto.data()?.placa ?? "",
        rota: `${c.frete.cidadeOrigem}/${c.frete.estadoOrigem} → ${c.frete.cidadeDestino}/${c.frete.estadoDestino}`,
        carga: c.frete.descricaoCarga ?? "",
        token: atual?.token ?? randomBytes(12).toString("base64url"),
        [ETAPAS[idx].id]: atual?.[ETAPAS[idx].id] ?? FieldValue.serverTimestamp(),
        atualizadoEm: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    // Avisa o cliente (central de avisos e celular).
    await avisar([c.frete.clienteUid], {
      titulo: `Carga ${ETAPAS[idx].rotulo.toLowerCase()}`,
      corpo: `${perfil.data()?.nomeCompleto ?? "O motorista"} marcou "${ETAPAS[idx].rotulo}" no frete ${c.frete.cidadeOrigem} → ${c.frete.cidadeDestino}.`,
      href: `/mensagens/${conversaId}`,
    }).catch(() => {});

    const d = (await ref.get()).data();
    return NextResponse.json(resposta(d, c.freteId, true));
  } catch (e) {
    console.error("Erro entrega POST:", e);
    return NextResponse.json({ erro: "Falha ao marcar a etapa." }, { status: 500 });
  }
}
