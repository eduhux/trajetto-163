import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Conta quantas vezes os fretes foram vistos por quem tem conta (busca e link do
 * frete). O navegador manda cada frete uma vez por sessão; quem anunciou não conta.
 */
export async function POST(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ ok: false }, { status: 401 });
    const { uid } = await getAdminAuth().verifyIdToken(t);
    const corpo = (await req.json().catch(() => ({}))) as { ids?: unknown };
    const ids = [
      ...new Set(
        (Array.isArray(corpo.ids) ? corpo.ids : []).filter(
          (x): x is string => typeof x === "string" && x.length > 0 && x.length <= 64 && !x.includes("/"),
        ),
      ),
    ].slice(0, 30);
    if (!ids.length) return NextResponse.json({ ok: true, contados: 0 });

    const db = getAdminDb();
    const snaps = await db.getAll(...ids.map((id) => db.collection(COLLECTIONS.fretes).doc(id)));
    const batch = db.batch();
    let contados = 0;
    for (const s of snaps) {
      const f = s.data();
      if (!f || f.status !== "ativo" || f.clienteUid === uid) continue;
      batch.update(s.ref, { visualizacoes: FieldValue.increment(1) });
      contados++;
    }
    if (contados) await batch.commit();
    return NextResponse.json({ ok: true, contados });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
