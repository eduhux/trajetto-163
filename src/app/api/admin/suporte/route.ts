import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { avisar } from "@/lib/alertas/enviar";
import { paraMs } from "@/lib/assinaturas/vencimento";
import { lerMensagens } from "@/lib/suporte/servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function exigirAdmin(req: NextRequest) {
  const h = req.headers.get("authorization") ?? "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return null;
  const { uid } = await getAdminAuth().verifyIdToken(t);
  const u = (await getAdminDb().collection(COLLECTIONS.users).doc(uid).get()).data();
  return u?.admin === true ? { uid, nome: (u.nomeCompleto as string) ?? "Equipe" } : null;
}

/** Lista de conversas de suporte, ou as mensagens de uma (com ?uid=). */
export async function GET(req: NextRequest) {
  const admin = await exigirAdmin(req).catch(() => null);
  if (!admin) return NextResponse.json({ erro: "Acesso restrito." }, { status: 403 });
  const db = getAdminDb();
  const uid = req.nextUrl.searchParams.get("uid");
  if (uid) {
    const ref = db.collection(COLLECTIONS.suporte).doc(uid);
    const conv = (await ref.get()).data();
    if (!conv) return NextResponse.json({ erro: "Conversa não encontrada." }, { status: 404 });
    if (conv.naoLidasAdmin) await ref.update({ naoLidasAdmin: 0 });
    return NextResponse.json({ mensagens: await lerMensagens(uid, 200), status: conv.status });
  }
  const snap = await db.collection(COLLECTIONS.suporte).orderBy("atualizadoEm", "desc").limit(100).get();
  const conversas = snap.docs.map((d) => {
    const x = d.data();
    return {
      uid: d.id,
      nome: x.nome ?? "Usuário",
      email: x.email ?? "",
      tipoConta: x.tipoConta ?? "",
      status: x.status ?? "aberto",
      ultimaMensagem: x.ultimaMensagem ?? "",
      naoLidas: Number(x.naoLidasAdmin ?? 0),
      atualizadoEm: paraMs(x.atualizadoEm) ?? 0,
    };
  });
  return NextResponse.json({ conversas });
}

/** Responde ({ uid, texto }) ou encerra ({ uid, resolver: true }) uma conversa. */
export async function POST(req: NextRequest) {
  try {
    const admin = await exigirAdmin(req);
    if (!admin) return NextResponse.json({ erro: "Acesso restrito." }, { status: 403 });
    const corpo = (await req.json().catch(() => ({}))) as { uid?: string; texto?: string; resolver?: boolean };
    const uid = String(corpo.uid ?? "");
    const db = getAdminDb();
    const ref = db.collection(COLLECTIONS.suporte).doc(uid || "-");
    const conv = (await ref.get()).data();
    if (!conv) return NextResponse.json({ erro: "Conversa não encontrada." }, { status: 404 });

    if (corpo.resolver) {
      await ref.update({ status: "resolvido", atualizadoEm: FieldValue.serverTimestamp(), naoLidasAdmin: 0 });
      return NextResponse.json({ ok: true });
    }

    const texto = String(corpo.texto ?? "").trim().slice(0, 4000);
    if (!texto) return NextResponse.json({ erro: "Escreva a resposta." }, { status: 400 });
    const lote = db.batch();
    lote.set(ref.collection("mensagens").doc(), {
      autor: "admin",
      texto,
      adminUid: admin.uid,
      em: FieldValue.serverTimestamp(),
    });
    lote.update(ref, {
      status: "respondido",
      ultimaMensagem: `Equipe: ${texto.slice(0, 130)}`,
      atualizadoEm: FieldValue.serverTimestamp(),
      naoLidasUsuario: FieldValue.increment(1),
      naoLidasAdmin: 0,
    });
    await lote.commit();
    await avisar([uid], {
      titulo: "Resposta do suporte",
      corpo: texto.slice(0, 120),
      href: "/painel?suporte=1",
    }).catch(() => {});
    return NextResponse.json({ ok: true, mensagens: await lerMensagens(uid, 200) });
  } catch (e) {
    console.error("Erro admin suporte:", e);
    return NextResponse.json({ erro: "Não foi possível responder." }, { status: 500 });
  }
}
