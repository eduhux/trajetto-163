import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Nota de pagador dos clientes que aparecem na busca de fretes.
 * Devolve só a média e o total de avaliações, nada pessoal.
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    await getAdminAuth().verifyIdToken(idToken);

    const { uids } = (await req.json().catch(() => ({}))) as { uids?: unknown };
    const lista = Array.isArray(uids)
      ? [...new Set(uids.filter((u): u is string => typeof u === "string" && u.length < 128))].slice(0, 100)
      : [];
    if (!lista.length) return NextResponse.json({ notas: {} });

    const db = getAdminDb();
    const refs = lista.map((u) => db.collection(COLLECTIONS.users).doc(u));
    const snaps = await db.getAll(...refs, { fieldMask: ["avaliacaoMediaCliente", "totalAvaliacoesCliente"] });
    const notas: Record<string, { nota: number; total: number }> = {};
    for (const s of snaps) {
      const d = s.data();
      const total = Number(d?.totalAvaliacoesCliente ?? 0);
      if (total > 0) notas[s.id] = { nota: Number(d?.avaliacaoMediaCliente ?? 0), total };
    }
    return NextResponse.json({ notas });
  } catch (e) {
    console.error("Erro notas clientes:", e);
    return NextResponse.json({ notas: {} });
  }
}
