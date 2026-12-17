import { NextResponse } from "next/server";
import { atualizarTodasFontes } from "@/lib/rodovias/dnit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Verificador do portal de rodovias, chamado a cada 15 minutos por um agendador
 * externo. É público e seguro: cada fonte só é lida de novo depois de 15 minutos,
 * não importa quantas vezes isto seja chamado. Devolve quantos avisos novos
 * entraram por fonte (-1 quando a fonte não respondeu direito).
 */
export async function GET() {
  const novos = await atualizarTodasFontes();
  return NextResponse.json({ ok: true, novos, em: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
