/**
 * Avisos do Trajjeto: grava na central de avisos e manda notificação para
 * os aparelhos que a pessoa liberou (Web Push, sem custo).
 */
import webpush from "web-push";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

let configurado = false;
function configurar(): boolean {
  if (configurado) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails("mailto:contato@trajjeto163.com.br", pub, priv);
  configurado = true;
  return true;
}

export interface Aviso {
  titulo: string;
  corpo: string;
  href: string;
}

/** Envia o mesmo aviso para várias pessoas. Falha de um aparelho não trava os outros. */
export async function avisar(uids: string[], aviso: Aviso) {
  const db = getAdminDb();
  const unicos = [...new Set(uids)].slice(0, 300);
  if (!unicos.length) return;

  // 1) Central de avisos dentro do site.
  const lote = db.batch();
  for (const uid of unicos) {
    lote.set(db.collection(COLLECTIONS.notificacoes).doc(), {
      destinatarioUid: uid,
      tipo: "sistema",
      titulo: aviso.titulo,
      corpo: aviso.corpo,
      lida: false,
      href: aviso.href,
      criadoEm: FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp(),
    });
  }
  await lote.commit();

  // 2) Notificação no celular/computador.
  if (!configurar()) return;
  const inscricoes = await Promise.all(
    chunks(unicos, 30).map((parte) =>
      db.collection(COLLECTIONS.inscricoesPush).where("uid", "in", parte).get(),
    ),
  );
  const payload = JSON.stringify(aviso);
  await Promise.all(
    inscricoes
      .flatMap((s) => s.docs)
      .map(async (d) => {
        try {
          await webpush.sendNotification(d.data().inscricao, payload, { TTL: 60 * 60 * 12 });
        } catch (e) {
          // Aparelho desinstalou ou bloqueou: apaga a inscrição.
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await d.ref.delete().catch(() => {});
        }
      }),
  );
}

function chunks<T>(lista: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < lista.length; i += n) out.push(lista.slice(i, i + n));
  return out;
}

/** Motoristas com rota salva que combina com o frete publicado. */
export async function avisarMotoristasDaRota(frete: {
  id: string;
  clienteUid: string;
  estadoOrigem: string;
  cidadeOrigem: string;
  estadoDestino: string;
  cidadeDestino: string;
  valorTexto: string;
  descricaoCarga: string;
}) {
  const db = getAdminDb();
  const snap = await db
    .collection(COLLECTIONS.rotasMotorista)
    .where("ufOrigem", "==", frete.estadoOrigem)
    .where("ufDestino", "==", frete.estadoDestino)
    .limit(500)
    .get();
  const uids = snap.docs
    .map((d) => d.data())
    .filter(
      (r) =>
        r.uid !== frete.clienteUid &&
        (!r.cidadeOrigem || r.cidadeOrigem === frete.cidadeOrigem) &&
        (!r.cidadeDestino || r.cidadeDestino === frete.cidadeDestino),
    )
    .map((r) => r.uid as string);
  await avisar(uids, {
    titulo: `Frete na sua rota: ${frete.cidadeOrigem} → ${frete.cidadeDestino}`,
    corpo: `${frete.descricaoCarga} · ${frete.valorTexto}`,
    href: `/frete/${frete.id}`,
  });
}
