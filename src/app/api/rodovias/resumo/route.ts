import { NextResponse } from "next/server";
import { listarAvisos } from "@/lib/rodovias/dnit";

export const runtime = "nodejs";
export const revalidate = 300;

/** Quantos bloqueios e alertas estão no portal agora, no total e por estado. Cache de 5 minutos. */
export async function GET() {
  const avisos = await listarAvisos().catch(() => []);
  const bloqueios = avisos.filter((a) => a.tipo === "interdicao" || a.tipo === "parcial" || a.tipo === "restricao");
  const porUf: Record<string, number> = {};
  for (const a of bloqueios) if (a.uf) porUf[a.uf] = (porUf[a.uf] ?? 0) + 1;
  const alertasDefesaCivil = avisos.filter((a) => a.tipo === "defesa_civil").length;
  return NextResponse.json(
    { bloqueios: bloqueios.length, porUf, alertasDefesaCivil },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
