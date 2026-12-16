import { NextRequest, NextResponse, after } from "next/server";
import { varrerFilaDeAlertas } from "@/lib/alertas/enviar";
import { lerEntregaPublica } from "@/lib/entregas/acompanhar";
import { varrerAvisosDnit } from "@/lib/rodovias/dnit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Posição e etapas para o link público (o mapa pergunta de tempos em tempos). */
export async function GET(req: NextRequest) {
  // Aproveita a visita para soltar os alertas de frete que estavam na fila.
  after(varrerFilaDeAlertas);
  after(varrerAvisosDnit);
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const t = req.nextUrl.searchParams.get("t") ?? "";
  const r = await lerEntregaPublica(id, t);
  if (!r) return NextResponse.json({ erro: "Link inválido." }, { status: 404 });
  return NextResponse.json(r.rastreio, { headers: { "Cache-Control": "no-store" } });
}
