import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { isPremium } from "@/config/planos";
import { planoEfetivo, paraMs } from "@/lib/assinaturas/vencimento";
import { avisar } from "@/lib/alertas/enviar";
import { temSeloAtivo } from "@/lib/selo/selo";
import { consultarCnpj } from "@/lib/cnpj/consulta";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function quem(req: NextRequest) {
  const h = req.headers.get("authorization") ?? "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return null;
  return (await getAdminAuth().verifyIdToken(t)).uid;
}

/** Situação do Selo Profissional da própria conta. */
export async function GET(req: NextRequest) {
  const uid = await quem(req).catch(() => null);
  if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  const db = getAdminDb();
  const [s, u] = await Promise.all([
    db.collection(COLLECTIONS.selos).doc(uid).get(),
    db.collection(COLLECTIONS.users).doc(uid).get(),
  ]);
  const selo = s.data();
  return NextResponse.json({
    status: selo?.status ?? null,
    motivo: selo?.motivo ?? null,
    ativo: temSeloAtivo(selo, u.data()),
    pedidoEm: paraMs(selo?.pedidoEm),
  });
}

/**
 * Pede o Selo Profissional (só quem é Pro). Motorista informa o RNTRC e o
 * admin confere. A empresa usa o CNPJ do cadastro: com o CNPJ ativo na
 * Receita o selo sai na hora; se a consulta falhar, fica para o admin.
 */
export async function POST(req: NextRequest) {
  try {
    const uid = await quem(req);
    if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const db = getAdminDb();
    const perfil = (await db.collection(COLLECTIONS.users).doc(uid).get()).data();
    if (!perfil || perfil.suspenso === true) {
      return NextResponse.json({ erro: "Conta indisponível." }, { status: 403 });
    }
    if (!isPremium(planoEfetivo(perfil))) {
      return NextResponse.json({ erro: "O Selo Profissional faz parte do plano Pro.", motivo: "pro" }, { status: 403 });
    }

    const corpo = (await req.json().catch(() => ({}))) as { rntrc?: string };
    const motorista = perfil.tipoConta === "motorista";
    const documento = String(perfil.documento ?? "").replace(/\D/g, "");
    let rntrc: string | null = null;
    if (motorista) {
      rntrc = String(corpo.rntrc ?? "").replace(/\D/g, "");
      if (rntrc.length < 8 || rntrc.length > 9) {
        return NextResponse.json({ erro: "Informe o RNTRC da ANTT (8 ou 9 números)." }, { status: 400 });
      }
    } else if (documento.length !== 14) {
      return NextResponse.json(
        { erro: "O Selo Profissional da empresa precisa de um CNPJ no cadastro. Atualize no seu perfil." },
        { status: 400 },
      );
    }

    const ref = db.collection(COLLECTIONS.selos).doc(uid);
    const atual = (await ref.get()).data();
    if (atual?.status === "aprovado") return NextResponse.json({ erro: "Seu selo já foi aprovado." }, { status: 400 });
    if (atual?.status === "pendente") return NextResponse.json({ erro: "Seu pedido já está em análise." }, { status: 400 });

    // Empresa: confere o CNPJ na Receita e aprova sozinho quando está ativo.
    if (!motorista) {
      const receita = await consultarCnpj(documento);
      if (receita === "nao_encontrado") {
        return NextResponse.json(
          { erro: "Esse CNPJ não aparece na Receita Federal. Confira o número no seu perfil." },
          { status: 400 },
        );
      }
      if (receita && !receita.ativa) {
        return NextResponse.json(
          { erro: `Na Receita Federal esse CNPJ está com situação "${receita.situacao}". O selo exige CNPJ ativo.` },
          { status: 400 },
        );
      }
      if (receita?.ativa) {
        await ref.set({
          uid,
          nome: perfil.nomeCompleto ?? "Usuário",
          tipoConta: "cliente",
          rntrc: null,
          cnpj: documento,
          razaoSocial: receita.razaoSocial,
          telefone: perfil.telefone ?? "",
          status: "aprovado",
          motivo: null,
          automatico: true,
          pedidoEm: FieldValue.serverTimestamp(),
          decididoPor: "receita",
          decididoEm: FieldValue.serverTimestamp(),
        });
        await avisar([uid], {
          titulo: "Selo Profissional aprovado",
          corpo: `CNPJ ativo na Receita (${receita.razaoSocial}). O selo já aparece nos seus fretes.`,
          href: "/assinatura",
        }).catch(() => {});
        return NextResponse.json({ ok: true, status: "aprovado" });
      }
    }

    await ref.set({
      uid,
      nome: perfil.nomeCompleto ?? "Usuário",
      tipoConta: motorista ? "motorista" : "cliente",
      rntrc,
      cnpj: motorista ? null : documento,
      telefone: perfil.telefone ?? "",
      status: "pendente",
      motivo: null,
      pedidoEm: FieldValue.serverTimestamp(),
    });

    // Aviso para os admins.
    const admins = await db.collection(COLLECTIONS.users).where("admin", "==", true).limit(5).get();
    await avisar(
      admins.docs.map((d) => d.id),
      { titulo: "Pedido de Selo Profissional", corpo: perfil.nomeCompleto ?? "Usuário", href: "/admin?aba=selos" },
    ).catch(() => {});

    return NextResponse.json({ ok: true, status: "pendente" });
  } catch (e) {
    console.error("Erro selo:", e);
    return NextResponse.json({ erro: "Não foi possível enviar o pedido." }, { status: 500 });
  }
}
