import { NextResponse } from "next/server";
import { atualizarTodasFontes } from "@/lib/rodovias/dnit";
import { getAdminDb } from "@/lib/firebase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
// O feed da Defesa Civil (gov.br) não responde fora do Brasil: roda em São Paulo.
export const preferredRegion = "gru1";

/**
 * Verificador do portal de rodovias, chamado a cada 15 minutos por um agendador
 * externo. É público e seguro: cada fonte só é lida de novo depois de 15 minutos,
 * não importa quantas vezes isto seja chamado. Devolve quantos avisos novos
 * entraram por fonte (-1 quando a fonte não respondeu direito) e o último erro.
 */
export async function GET() {
  const novos = await atualizarTodasFontes();
  const metas = await getAdminDb().getAll(
    ...["rodovias_motiva", "rodovias_defesa_civil"].map((id) => getAdminDb().collection("config").doc(id)),
  );
  const ultimoErro = Object.fromEntries(
    metas.map((d) => [d.id, d.data()?.erro ? { erro: d.data()?.erro, em: d.data()?.erroEm?.toDate?.() } : null]),
  );
  return NextResponse.json({ ok: true, novos, ultimoErro, em: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
