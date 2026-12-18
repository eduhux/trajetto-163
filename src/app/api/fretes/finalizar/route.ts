import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { contemContato } from "@/lib/moderacao/contato";
import { avisar } from "@/lib/alertas/enviar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * A empresa finaliza o frete em nome de um motorista cadastrado, com nota
 * opcional. Se ele negociou o frete pelo site (chat, "Fechei com ele" ou
 * contato registrado), conta na reputação na hora. Se não, o motorista recebe
 * um aviso para confirmar, e só depois a viagem e a nota entram no perfil dele.
 */
export async function POST(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const { uid: clienteUid } = await getAdminAuth().verifyIdToken(t);

    const body = (await req.json().catch(() => ({}))) as {
      freteId?: string;
      motoristaUid?: string;
      nota?: number | null;
      comentario?: string | null;
    };
    const freteId = String(body.freteId ?? "");
    const motoristaUid = String(body.motoristaUid ?? "");
    const nota = body.nota == null || body.nota === 0 ? null : Number(body.nota);
    const comentario = String(body.comentario ?? "").trim().slice(0, 400);
    if (!freteId || !motoristaUid) return NextResponse.json({ erro: "Escolha o motorista." }, { status: 400 });
    if (motoristaUid === clienteUid) return NextResponse.json({ erro: "Escolha outro motorista." }, { status: 400 });
    if (nota !== null && (!Number.isInteger(nota) || nota < 1 || nota > 5)) {
      return NextResponse.json({ erro: "Nota inválida." }, { status: 400 });
    }
    if (comentario && contemContato(comentario)) {
      return NextResponse.json({ erro: "Não inclua telefone ou WhatsApp no comentário." }, { status: 400 });
    }

    const db = getAdminDb();
    const freteRef = db.collection(COLLECTIONS.fretes).doc(freteId);
    const motoristaRef = db.collection(COLLECTIONS.motoristas).doc(motoristaUid);
    const userMotoristaRef = db.collection(COLLECTIONS.users).doc(motoristaUid);
    const avaliacaoRef = db.collection(COLLECTIONS.avaliacoes).doc(freteId);
    const entregaRef = db.collection(COLLECTIONS.entregas).doc(freteId);
    const [a, b] = [clienteUid, motoristaUid].sort();
    const conversaRef = db.collection(COLLECTIONS.conversas).doc(`${freteId}_${a}_${b}`);

    let frete: FirebaseFirestore.DocumentData = {};
    let negociou = false;
    await db.runTransaction(async (tx) => {
      const [freteSnap, userSnap, motoristaSnap, avaliacaoSnap, entregaSnap, conversaSnap, mensagemSnap, interessadoSnap] =
        await Promise.all([
          tx.get(freteRef),
          tx.get(userMotoristaRef),
          tx.get(motoristaRef),
          tx.get(avaliacaoRef),
          tx.get(entregaRef),
          tx.get(conversaRef),
          tx.get(conversaRef.collection(COLLECTIONS.mensagens).where("autorUid", "==", motoristaUid).limit(1)),
          tx.get(
            db.collection(COLLECTIONS.interessados).where("freteId", "==", freteId).where("uid", "==", motoristaUid).limit(1),
          ),
        ]);
      if (!freteSnap.exists) throw new Error("FRETE_NAO_ENCONTRADO");
      frete = freteSnap.data()!;
      if (frete.clienteUid !== clienteUid) throw new Error("NAO_E_DONO");
      if (frete.status !== "ativo") throw new Error("FRETE_NAO_ATIVO");
      if (avaliacaoSnap.exists) throw new Error("JA_AVALIADO");
      const usuario = userSnap.data();
      if (!usuario || usuario.tipoConta !== "motorista" || usuario.suspenso === true) throw new Error("NAO_E_MOTORISTA");

      negociou =
        (entregaSnap.exists && entregaSnap.data()!.motoristaUid === motoristaUid) ||
        (conversaSnap.exists && !mensagemSnap.empty) ||
        !interessadoSnap.empty;

      tx.update(freteRef, {
        status: "finalizado",
        motoristaUid,
        finalizadoPelaEmpresa: true,
        confirmacaoMotorista: negociou ? "dispensada" : "pendente",
        finalizadoEm: FieldValue.serverTimestamp(),
        atualizadoEm: FieldValue.serverTimestamp(),
      });
      if (nota !== null) {
        tx.set(avaliacaoRef, {
          freteId,
          motoristaUid,
          clienteUid,
          clienteNome: frete.clienteNome ?? "Cliente",
          nota,
          comentario: comentario || null,
          pendenteConfirmacao: !negociou,
          criadoEm: FieldValue.serverTimestamp(),
          atualizadoEm: FieldValue.serverTimestamp(),
        });
      }
      // Negociou pelo site: entra na reputação na hora.
      if (negociou && motoristaSnap.exists) {
        const m = motoristaSnap.data()!;
        const total = Number(m.totalAvaliacoes ?? 0);
        const media = Number(m.avaliacaoMedia ?? 0);
        const novo: Record<string, unknown> = {
          totalFretesRealizados: Number(m.totalFretesRealizados ?? 0) + 1,
          atualizadoEm: FieldValue.serverTimestamp(),
        };
        if (nota !== null) {
          novo.totalAvaliacoes = total + 1;
          novo.avaliacaoMedia = Math.round(((media * total + nota) / (total + 1)) * 100) / 100;
        }
        tx.update(motoristaRef, novo);
      }
    });

    const rota = `${frete.cidadeOrigem}/${frete.estadoOrigem} → ${frete.cidadeDestino}/${frete.estadoDestino}`;
    await avisar(
      [motoristaUid],
      negociou
        ? { titulo: "Frete finalizado", corpo: `${frete.clienteNome ?? "A empresa"} finalizou o frete ${rota} com você.`, href: "/realizados" }
        : {
            titulo: "Confirme o frete que você fez",
            corpo: `${frete.clienteNome ?? "Uma empresa"} registrou que você fez o frete ${rota}. Confirme para contar no seu histórico.`,
            href: "/realizados",
          },
    ).catch(() => {});

    return NextResponse.json({ ok: true, pendenteConfirmacao: !negociou });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const mapa: Record<string, [string, number]> = {
      FRETE_NAO_ENCONTRADO: ["Frete não encontrado.", 404],
      NAO_E_DONO: ["Você não é o dono deste frete.", 403],
      FRETE_NAO_ATIVO: ["Este frete já foi finalizado ou cancelado.", 409],
      JA_AVALIADO: ["Este frete já foi avaliado.", 409],
      NAO_E_MOTORISTA: ["Essa pessoa não tem cadastro de motorista ativo.", 400],
    };
    if (mapa[msg]) return NextResponse.json({ erro: mapa[msg][0] }, { status: mapa[msg][1] });
    console.error("Erro ao finalizar frete:", e);
    return NextResponse.json({ erro: "Não foi possível finalizar o frete." }, { status: 500 });
  }
}
