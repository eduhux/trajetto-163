import { NextRequest, NextResponse } from "next/server";
import { enviarAlertasPendentes } from "@/lib/alertas/enviar";
import { atualizarTodasFontes } from "@/lib/rodovias/dnit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Envia os alertas de frete que estavam esperando (quem não é Motorista Pro
 * recebe alguns minutos depois). Reserva diária da Vercel; no dia a dia a fila sai junto com o uso do site.
 */
export async function GET(req: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return NextResponse.json({ erro: "CRON_SECRET não configurado." }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  const enviados = await enviarAlertasPendentes();
  const avisosRodovia = await atualizarTodasFontes().catch(() => null);
  return NextResponse.json({ ok: true, enviados, avisosRodovia });
}
