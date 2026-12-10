import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { isPremium } from "@/config/planos";
import { planoEfetivo, paraMs } from "@/lib/assinaturas/vencimento";
import { selosAtivos } from "@/lib/selo/selo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface Interessado {
  uid: string;
  nome: string;
  whatsapp: string | null;
  canais: ("whatsapp" | "chat")[];
  conversaId: string | null;
  verificado: boolean;
  profissional: boolean;
  pro: boolean;
  nota: number;
  avaliacoes: number;
  placa: string;
  veiculo: string;
  em: number;
}

function linkWhatsapp(telefone: string, texto: string) {
  let d = String(telefone ?? "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

/**
 * Motoristas que chamaram sobre um frete, pelo WhatsApp ou pelo chat. Só o
 * dono do frete vê. Ordem: Motorista Pro, depois verificados, depois o mais recente.
 */
export async function GET(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const { uid } = await getAdminAuth().verifyIdToken(t);
    const freteId = req.nextUrl.searchParams.get("freteId") ?? "";
    if (!freteId || freteId.length > 64) return NextResponse.json({ erro: "Frete inválido." }, { status: 400 });

    const db = getAdminDb();
    const frete = (await db.collection(COLLECTIONS.fretes).doc(freteId).get()).data();
    if (!frete) return NextResponse.json({ erro: "Frete não encontrado." }, { status: 404 });
    if (frete.clienteUid !== uid) return NextResponse.json({ erro: "Acesso negado." }, { status: 403 });

    const [intSnap, convSnap, entrega] = await Promise.all([
      db.collection(COLLECTIONS.interessados).where("freteId", "==", freteId).limit(200).get(),
      db.collection(COLLECTIONS.conversas).where("freteId", "==", freteId).limit(200).get(),
      db.collection(COLLECTIONS.entregas).doc(freteId).get(),
    ]);

    const mapa = new Map<string, { canais: Set<"whatsapp" | "chat">; conversaId: string | null; em: number }>();
    for (const d of intSnap.docs) {
      const x = d.data();
      mapa.set(x.uid, {
        canais: new Set((x.canais ?? []) as ("whatsapp" | "chat")[]),
        conversaId: null,
        em: paraMs(x.ultimoContatoEm) ?? paraMs(x.criadoEm) ?? 0,
      });
    }
    for (const c of convSnap.docs) {
      const x = c.data();
      const outro = ((x.participantes ?? []) as string[]).find((p) => p !== uid);
      if (!outro) continue;
      const atual = mapa.get(outro) ?? { canais: new Set(), conversaId: null, em: 0 };
      atual.canais.add("chat");
      atual.conversaId = c.id;
      atual.em = Math.max(atual.em, paraMs(x.ultimaMensagemEm) ?? 0);
      mapa.set(outro, atual);
    }
    const uids = [...mapa.keys()].slice(0, 100);
    if (!uids.length) {
      return NextResponse.json({ interessados: [], fechadoCom: entrega.data()?.motoristaUid ?? null });
    }

    const [users, motos, selos] = await Promise.all([
      db.getAll(...uids.map((u) => db.collection(COLLECTIONS.users).doc(u))),
      db.getAll(...uids.map((u) => db.collection(COLLECTIONS.motoristas).doc(u))),
      selosAtivos(uids),
    ]);

    const texto = `Olá! Aqui é sobre o frete ${frete.cidadeOrigem} → ${frete.cidadeDestino} que publiquei no Trajjeto 163.`;
    const lista: Interessado[] = uids.map((u, i) => {
      const p = users[i].data() ?? {};
      const m = motos[i].data() ?? {};
      const info = mapa.get(u)!;
      return {
        uid: u,
        nome: p.nomeCompleto ?? "Motorista",
        whatsapp: linkWhatsapp(p.telefone ?? "", texto),
        canais: [...info.canais],
        conversaId: info.conversaId,
        verificado: m.verificado === true,
        profissional: selos.has(u),
        pro: isPremium(planoEfetivo(p)),
        nota: Number(m.avaliacaoMedia ?? 0),
        avaliacoes: Number(m.totalAvaliacoes ?? 0),
        placa: String(m.placa ?? "").toUpperCase(),
        veiculo: String(m.tipoVeiculo ?? ""),
        em: info.em,
      };
    });
    lista.sort((a, b) => Number(b.pro) - Number(a.pro) || Number(b.verificado) - Number(a.verificado) || b.em - a.em);

    return NextResponse.json({ interessados: lista, fechadoCom: entrega.data()?.motoristaUid ?? null });
  } catch (e) {
    console.error("Erro interessados:", e);
    return NextResponse.json({ erro: "Não foi possível carregar." }, { status: 500 });
  }
}
