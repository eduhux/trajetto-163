import { NextResponse, after } from "next/server";
import { atualizarDieselSeVelho, lerDieselAnp } from "@/lib/diesel/anp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Preço médio do diesel S10 por estado (ANP), para a calculadora. */
export async function GET() {
  const d = await lerDieselAnp();
  after(() => atualizarDieselSeVelho().catch(() => {}));
  return NextResponse.json(
    { semana: d.semana, porUF: d.porUF, fonte: "ANP, Levantamento de Preços de Combustíveis" },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
