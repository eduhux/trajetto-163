import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { paraMs } from "@/lib/assinaturas/vencimento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function linkWhatsapp(telefone: string, texto: string) {
  let d = String(telefone ?? "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

/** "Campinas/SP → Campo Grande/MS" → { ufDestino: "MS", cidadeDestino: "Campo Grande" } */
function destinoDaRota(rota: string) {
  const fim = rota.split("→").pop()?.trim() ?? "";
  const i = fim.lastIndexOf("/");
  if (i < 1) return { ufDestino: "", cidadeDestino: "" };
  return { ufDestino: fim.slice(i + 1).trim(), cidadeDestino: fim.slice(0, i).trim() };
}

/** Fretes fechados com o motorista: em andamento primeiro, depois os entregues. */
export async function GET(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const { uid } = await getAdminAuth().verifyIdToken(t);
    const db = getAdminDb();
    const snap = await db.collection(COLLECTIONS.entregas).where("motoristaUid", "==", uid).limit(60).get();
    const clientes = [...new Set(snap.docs.map((d) => d.data().clienteUid as string).filter(Boolean))];
    const perfis = clientes.length
      ? await db.getAll(...clientes.map((c) => db.collection(COLLECTIONS.users).doc(c)))
      : [];
    const porUid = new Map(perfis.map((p) => [p.id, p.data() ?? {}]));

    const viagens = snap.docs
      .map((d) => {
        const e = d.data();
        const cliente = porUid.get(e.clienteUid) ?? {};
        return {
          freteId: d.id,
          rota: e.rota ?? "",
          carga: e.carga ?? "",
          clienteNome: cliente.nomeCompleto ?? "Cliente",
          whatsapp: linkWhatsapp(cliente.telefone ?? "", `Olá! Aqui é o motorista do frete ${e.rota ?? ""} pelo Trajjeto 163.`),
          entregue: !!paraMs(e.entregue),
          ...destinoDaRota(String(e.rota ?? "")),
          fechadoEm: paraMs(e.fechadoEm) ?? paraMs(e.carregado) ?? 0,
        };
      })
      .sort((a, b) => Number(a.entregue) - Number(b.entregue) || b.fechadoEm - a.fechadoEm);
    return NextResponse.json({ viagens });
  } catch (e) {
    console.error("Erro viagens:", e);
    return NextResponse.json({ erro: "Não foi possível carregar." }, { status: 500 });
  }
}
