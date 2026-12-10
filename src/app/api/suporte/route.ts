import { NextRequest, NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { avisar } from "@/lib/alertas/enviar";
import { paraMs } from "@/lib/assinaturas/vencimento";
import { lerMensagens } from "@/lib/suporte/servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function quem(req: NextRequest) {
  const h = req.headers.get("authorization") ?? "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return null;
  return (await getAdminAuth().verifyIdToken(t)).uid;
}

/** Conversa de suporte da própria pessoa com a equipe. Marca as respostas como lidas. */
export async function GET(req: NextRequest) {
  const uid = await quem(req).catch(() => null);
  if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  const db = getAdminDb();
  const ref = db.collection(COLLECTIONS.suporte).doc(uid);
  const conv = (await ref.get()).data();
  if (!conv) return NextResponse.json({ status: null, mensagens: [], naoLidas: 0 });
  const soContar = req.nextUrl.searchParams.get("contar") === "1";
  if (soContar) return NextResponse.json({ naoLidas: Number(conv.naoLidasUsuario ?? 0) });
  if (conv.naoLidasUsuario) await ref.update({ naoLidasUsuario: 0 });
  return NextResponse.json({ status: conv.status ?? null, mensagens: await lerMensagens(uid), naoLidas: 0 });
}

/**
 * Manda uma mensagem para a equipe. "contexto" leva o que a pessoa já
 * conversou com o assistente, para a equipe não precisar perguntar de novo.
 */
export async function POST(req: NextRequest) {
  try {
    const uid = await quem(req);
    if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const corpo = (await req.json().catch(() => ({}))) as { texto?: string; contexto?: string };
    const texto = String(corpo.texto ?? "").trim().slice(0, 2000);
    if (!texto) return NextResponse.json({ erro: "Escreva a mensagem." }, { status: 400 });

    const db = getAdminDb();
    const perfil = (await db.collection(COLLECTIONS.users).doc(uid).get()).data();
    if (!perfil) return NextResponse.json({ erro: "Complete o cadastro." }, { status: 403 });
    const ref = db.collection(COLLECTIONS.suporte).doc(uid);
    const msgs = ref.collection("mensagens");

    // No máximo 30 mensagens por hora, contra abuso.
    const umaHora = Timestamp.fromMillis(Date.now() - 60 * 60 * 1000);
    const recentes = await msgs.where("em", ">=", umaHora).count().get();
    if (recentes.data().count >= 30) {
      return NextResponse.json({ erro: "Muitas mensagens em pouco tempo. Aguarde um pouco." }, { status: 429 });
    }

    const atual = (await ref.get()).data();
    const lote = db.batch();
    const contexto = String(corpo.contexto ?? "").trim().slice(0, 3000);
    if (contexto && (!atual || atual.status === "resolvido")) {
      lote.set(msgs.doc(), { autor: "assistente", texto: contexto, em: FieldValue.serverTimestamp() });
    }
    lote.set(msgs.doc(), { autor: "usuario", texto, em: Timestamp.fromMillis(Date.now() + 1) });
    lote.set(
      ref,
      {
        uid,
        nome: perfil.nomeCompleto ?? "Usuário",
        email: perfil.email ?? "",
        tipoConta: perfil.tipoConta ?? "",
        status: "aberto",
        ultimaMensagem: texto.slice(0, 140),
        atualizadoEm: FieldValue.serverTimestamp(),
        naoLidasAdmin: FieldValue.increment(1),
        ...(atual ? {} : { criadoEm: FieldValue.serverTimestamp() }),
      },
      { merge: true },
    );
    await lote.commit();

    // Avisa os admins, no máximo uma vez a cada 10 minutos por conversa.
    const ultimoAviso = paraMs(atual?.avisadoEm) ?? 0;
    if (Date.now() - ultimoAviso > 10 * 60 * 1000) {
      const admins = await db.collection(COLLECTIONS.users).where("admin", "==", true).limit(5).get();
      await avisar(
        admins.docs.map((d) => d.id),
        { titulo: "Nova mensagem no suporte", corpo: `${perfil.nomeCompleto ?? "Usuário"}: ${texto.slice(0, 90)}`, href: "/admin?aba=suporte" },
      ).catch(() => {});
      await ref.update({ avisadoEm: FieldValue.serverTimestamp() });
    }

    return NextResponse.json({ status: "aberto", mensagens: await lerMensagens(uid) });
  } catch (e) {
    console.error("Erro suporte:", e);
    return NextResponse.json({ erro: "Não foi possível enviar." }, { status: 500 });
  }
}
