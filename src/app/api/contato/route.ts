import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { avisar } from "@/lib/alertas/enviar";
import { formatCurrencyBRL } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function linkWhatsapp(telefone: string, texto: string) {
  let d = String(telefone ?? "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

/**
 * Motorista quer falar com quem anunciou pelo WhatsApp. Só para quem tem conta:
 * registra o interesse (o anunciante vê a lista e fecha com quem quiser) e
 * devolve o link do WhatsApp com a mensagem pronta.
 */
export async function POST(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Entre na sua conta para chamar no WhatsApp." }, { status: 401 });
    const decoded = await getAdminAuth().verifyIdToken(t);
    if (!decoded.email_verified) {
      return NextResponse.json({ erro: "Confirme o seu e-mail antes de chamar quem anunciou.", motivo: "email" }, { status: 403 });
    }
    const uid = decoded.uid;
    const { freteId } = (await req.json().catch(() => ({}))) as { freteId?: string };
    if (!freteId || freteId.length > 64) return NextResponse.json({ erro: "Frete inválido." }, { status: 400 });

    const db = getAdminDb();
    const freteRef = db.collection(COLLECTIONS.fretes).doc(freteId);
    const [freteSnap, eu] = await Promise.all([freteRef.get(), db.collection(COLLECTIONS.users).doc(uid).get()]);
    const frete = freteSnap.data();
    const perfil = eu.data();
    if (!frete || frete.status !== "ativo") return NextResponse.json({ erro: "Este frete não está mais ativo." }, { status: 400 });
    if (!perfil || perfil.suspenso === true) return NextResponse.json({ erro: "Conta indisponível." }, { status: 403 });
    if (frete.clienteUid === uid) return NextResponse.json({ erro: "Este frete é seu." }, { status: 400 });

    const dono = (await db.collection(COLLECTIONS.users).doc(frete.clienteUid).get()).data();
    const app = process.env.NEXT_PUBLIC_APP_URL ?? "https://trajjeto163.com.br";
    const valor = frete.valorACombinar ? "valor a combinar" : formatCurrencyBRL(Number(frete.valorFrete) || 0);
    const texto =
      `Olá! Vi seu frete no Trajjeto 163: ${frete.cidadeOrigem}/${frete.estadoOrigem} → ` +
      `${frete.cidadeDestino}/${frete.estadoDestino}, ${frete.descricaoCarga} (${valor}). ` +
      `Ainda está disponível?\n${app}/frete/${freteId}`;
    const link = linkWhatsapp(dono?.telefone ?? "", texto);
    if (!link) {
      return NextResponse.json(
        { erro: "Quem anunciou não tem WhatsApp válido no cadastro. Use o chat do site.", motivo: "sem_whatsapp" },
        { status: 400 },
      );
    }

    // Registra o interesse uma vez por motorista e frete.
    const ref = db.collection(COLLECTIONS.interessados).doc(`${freteId}_${uid}`);
    const novo = await db.runTransaction(async (tx) => {
      const atual = await tx.get(ref);
      tx.set(
        ref,
        {
          freteId,
          clienteUid: frete.clienteUid,
          uid,
          nome: perfil.nomeCompleto ?? "Motorista",
          canais: FieldValue.arrayUnion("whatsapp"),
          ultimoContatoEm: FieldValue.serverTimestamp(),
          ...(atual.exists ? {} : { criadoEm: FieldValue.serverTimestamp() }),
        },
        { merge: true },
      );
      if (!atual.exists) tx.update(freteRef, { contatosRecebidos: FieldValue.increment(1) });
      return !atual.exists;
    });

    if (novo) {
      await avisar([frete.clienteUid], {
        titulo: "Motorista interessado no seu frete",
        corpo: `${perfil.nomeCompleto ?? "Um motorista"} chamou no WhatsApp sobre ${frete.cidadeOrigem} → ${frete.cidadeDestino}.`,
        href: "/meus-fretes",
      }).catch(() => {});
    }

    return NextResponse.json({ link });
  } catch (e) {
    console.error("Erro contato:", e);
    return NextResponse.json({ erro: "Não foi possível abrir o WhatsApp." }, { status: 500 });
  }
}
