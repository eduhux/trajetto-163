import { NextRequest, NextResponse } from "next/server";
import { consultarCnpj } from "@/lib/cnpj/consulta";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Limite simples por endereço, para a consulta não virar robô de dados.
const usos = new Map<string, { n: number; ate: number }>();

/** Dados públicos de um CNPJ para preencher o cadastro da empresa. */
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  const agora = Date.now();
  const u = usos.get(ip);
  if (u && u.ate > agora && u.n >= 20) {
    return NextResponse.json({ erro: "Muitas consultas. Tente daqui a pouco." }, { status: 429 });
  }
  usos.set(ip, u && u.ate > agora ? { n: u.n + 1, ate: u.ate } : { n: 1, ate: agora + 10 * 60000 });

  const cnpj = (req.nextUrl.searchParams.get("cnpj") ?? "").replace(/\D/g, "");
  if (cnpj.length !== 14) return NextResponse.json({ erro: "CNPJ precisa ter 14 números." }, { status: 400 });
  const r = await consultarCnpj(cnpj);
  if (r === "nao_encontrado") {
    return NextResponse.json({ erro: "CNPJ não encontrado na Receita. Confira os números." }, { status: 404 });
  }
  if (!r) return NextResponse.json({ erro: "Consulta da Receita fora do ar agora." }, { status: 503 });
  return NextResponse.json(r);
}
