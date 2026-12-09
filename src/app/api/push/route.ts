import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Inscricao {
  endpoint?: string;
  keys?: { p256dh?: string; auth?: string };
}

async function quem(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) return null;
  return (await getAdminAuth().verifyIdToken(idToken)).uid;
}

const idDe = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex").slice(0, 40);

/** Liga as notificações neste aparelho. */
export async function POST(req: NextRequest) {
  try {
    const uid = await quem(req);
    if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const { inscricao } = (await req.json().catch(() => ({}))) as { inscricao?: Inscricao };
    const ep = inscricao?.endpoint ?? "";
    if (!/^https:\/\//.test(ep) || ep.length > 1000 || !inscricao?.keys?.p256dh || !inscricao.keys.auth) {
      return NextResponse.json({ erro: "Inscrição inválida." }, { status: 400 });
    }
    await getAdminDb()
      .collection(COLLECTIONS.inscricoesPush)
      .doc(idDe(ep))
      .set({
        uid,
        inscricao: { endpoint: ep, keys: { p256dh: inscricao.keys.p256dh, auth: inscricao.keys.auth } },
        criadoEm: FieldValue.serverTimestamp(),
      });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Erro push POST:", e);
    return NextResponse.json({ erro: "Falha ao ligar as notificações." }, { status: 500 });
  }
}

/** Desliga as notificações neste aparelho. */
export async function DELETE(req: NextRequest) {
  const uid = await quem(req).catch(() => null);
  if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  const ep = req.nextUrl.searchParams.get("endpoint") ?? "";
  const ref = getAdminDb().collection(COLLECTIONS.inscricoesPush).doc(idDe(ep));
  const d = (await ref.get()).data();
  if (d && d.uid === uid) await ref.delete();
  return NextResponse.json({ ok: true });
}
