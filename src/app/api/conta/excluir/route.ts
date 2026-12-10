import { NextRequest, NextResponse } from "next/server";
import { FieldValue, type DocumentReference } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { cancelarPreapproval } from "@/lib/mercadopago/client";
import { COLLECTIONS } from "@/lib/firebase/collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Nome mostrado no lugar de quem excluiu a conta. */
const NOME_EXCLUIDO = "Usuário excluído";

/** Texto que a pessoa precisa digitar para confirmar. */
const CONFIRMACAO = "EXCLUIR";

/** Grava em lotes de ate 400 operacoes (limite do Firestore e 500). */
async function emLotes(
  ops: Array<(b: FirebaseFirestore.WriteBatch) => void>,
) {
  const db = getAdminDb();
  for (let i = 0; i < ops.length; i += 400) {
    const batch = db.batch();
    ops.slice(i, i + 400).forEach((op) => op(batch));
    await batch.commit();
  }
}

/**
 * Exclui a conta do usuario logado (direito previsto na LGPD).
 *
 * - Cancela a assinatura Premium no Mercado Pago, se houver. Se o cancelamento
 *   falhar, nada e apagado, para a pessoa nao continuar sendo cobrada.
 * - Encerra os fretes ativos e tira o nome e a foto de todos os fretes dela.
 * - Nas conversas e avaliacoes, troca o nome por "Usuario excluido": o
 *   historico continua fazendo sentido para a outra parte, sem dados pessoais.
 * - Apaga perfil, dados de motorista, notificacoes, contadores, fotos e o login.
 */
export async function POST(req: NextRequest) {
  try {
    // 1) Autentica e confere a confirmacao.
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) {
      return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    }
    const { uid } = await getAdminAuth().verifyIdToken(idToken);

    const corpo = (await req.json().catch(() => ({}))) as { confirmacao?: string };
    if ((corpo.confirmacao ?? "").trim().toUpperCase() !== CONFIRMACAO) {
      return NextResponse.json(
        { erro: `Digite ${CONFIRMACAO} para confirmar.` },
        { status: 400 },
      );
    }

    const db = getAdminDb();

    // 2) Cancela assinaturas ativas antes de qualquer outra coisa.
    const assinaturas = await db
      .collection(COLLECTIONS.assinaturas)
      .where("uid", "==", uid)
      .get();
    for (const a of assinaturas.docs.filter((d) => d.data().status === "ativa")) {
      try {
        await cancelarPreapproval(a.id);
      } catch (e) {
        console.error("Excluir conta: falha ao cancelar assinatura", a.id, e);
        return NextResponse.json(
          {
            erro:
              "Não conseguimos cancelar sua assinatura no Mercado Pago agora. Tente de novo em alguns minutos ou escreva para o nosso e-mail de contato.",
          },
          { status: 502 },
        );
      }
      // O registro do pagamento fica guardado (obrigacao fiscal), sem dados pessoais.
      await a.ref.set(
        {
          status: "cancelada",
          canceladaEm: FieldValue.serverTimestamp(),
          atualizadoEm: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }

    // 3) Busca tudo o que cita a pessoa.
    const [fretes, conversas, avaliacoesFeitas, avaliacoesRecebidasComoCliente, notificacoes, uso, rotas, push, disponiveis] =
      await Promise.all([
        db.collection(COLLECTIONS.fretes).where("clienteUid", "==", uid).get(),
        db.collection(COLLECTIONS.conversas).where("participantes", "array-contains", uid).get(),
        db.collection(COLLECTIONS.avaliacoes).where("clienteUid", "==", uid).get(),
        db.collection(COLLECTIONS.avaliacoesCliente).where("avaliadorUid", "==", uid).get(),
        db.collection(COLLECTIONS.notificacoes).where("destinatarioUid", "==", uid).get(),
        db.collection("uso_publicacoes").where("uid", "==", uid).get(),
        db.collection(COLLECTIONS.rotasMotorista).where("uid", "==", uid).get(),
        db.collection(COLLECTIONS.inscricoesPush).where("uid", "==", uid).get(),
        db.collection(COLLECTIONS.disponiveis).where("uid", "==", uid).get(),
      ]);

    const ops: Array<(b: FirebaseFirestore.WriteBatch) => void> = [];
    const agora = FieldValue.serverTimestamp();

    // Fretes: os ativos sao encerrados; todos perdem nome e foto.
    for (const f of fretes.docs) {
      const ativo = f.data().status === "ativo";
      ops.push((b) =>
        b.update(f.ref, {
          clienteNome: NOME_EXCLUIDO,
          clienteFotoUrl: null,
          ...(ativo ? { status: "cancelado" } : {}),
          atualizadoEm: agora,
        }),
      );
    }

    // Conversas: o outro participante continua vendo o historico, sem o nome.
    for (const c of conversas.docs) {
      ops.push((b) =>
        b.update(c.ref, {
          [`metaParticipantes.${uid}`]: { nome: NOME_EXCLUIDO, fotoUrl: null },
          atualizadoEm: agora,
        }),
      );
    }

    // Avaliacoes que a pessoa fez: a nota fica (reputacao da outra parte), o nome sai.
    for (const a of avaliacoesFeitas.docs) {
      ops.push((b) => b.update(a.ref, { clienteNome: NOME_EXCLUIDO }));
    }
    for (const a of avaliacoesRecebidasComoCliente.docs) {
      ops.push((b) => b.update(a.ref, { avaliadorNome: NOME_EXCLUIDO }));
    }

    // O que e so dela: apaga.
    const apagar: DocumentReference[] = [
      ...notificacoes.docs.map((d) => d.ref),
      ...uso.docs.map((d) => d.ref),
      ...rotas.docs.map((d) => d.ref),
      ...disponiveis.docs.map((d) => d.ref),
      ...push.docs.map((d) => d.ref),
      db.collection(COLLECTIONS.motoristas).doc(uid),
      db.collection(COLLECTIONS.users).doc(uid),
    ];
    for (const ref of apagar) ops.push((b) => b.delete(ref));

    await emLotes(ops);

    // 4) Fotos de perfil e da CNH. Se o Storage estiver indisponivel, segue:
    //    os arquivos ficam sem nenhum vinculo com a conta e sao apagados depois.
    try {
      const bucketName = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (bucketName) {
        const bucket = getStorage().bucket(bucketName);
        await Promise.all([
          bucket.deleteFiles({ prefix: `perfis/${uid}/` }),
          bucket.deleteFiles({ prefix: `cnh/${uid}/` }),
        ]);
      }
    } catch (e) {
      console.error("Excluir conta: nao foi possivel apagar as fotos de", uid, e);
    }

    // 5) Por ultimo, o login.
    await getAdminAuth().deleteUser(uid);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Erro ao excluir conta:", e);
    return NextResponse.json(
      { erro: "Não foi possível excluir a conta. Tente de novo." },
      { status: 500 },
    );
  }
}
