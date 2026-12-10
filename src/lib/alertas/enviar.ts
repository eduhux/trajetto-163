/**
 * Avisos do Trajjeto: grava na central de avisos e manda notificação para
 * os aparelhos que a pessoa liberou (Web Push, sem custo).
 */
import webpush from "web-push";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { MINUTOS_ALERTA_ANTECIPADO, isPremium } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";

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

/** Dados do frete que vão no aviso. */
export interface FreteAviso {
  id: string;
  clienteUid: string;
  estadoOrigem: string;
  cidadeOrigem: string;
  estadoDestino: string;
  cidadeDestino: string;
  valorTexto: string;
  descricaoCarga: string;
  urgente?: boolean;
}

function avisoDoFrete(frete: FreteAviso): Aviso {
  return {
    titulo: `${frete.urgente ? "Frete urgente" : "Frete"} na sua rota: ${frete.cidadeOrigem} → ${frete.cidadeDestino}`,
    corpo: `${frete.descricaoCarga} · ${frete.valorTexto}`,
    href: `/frete/${frete.id}`,
  };
}

/** Motoristas com rota salva que combina com o frete. */
async function motoristasDaRota(frete: FreteAviso) {
  const snap = await getAdminDb()
    .collection(COLLECTIONS.rotasMotorista)
    .where("ufOrigem", "==", frete.estadoOrigem)
    .where("ufDestino", "==", frete.estadoDestino)
    .limit(500)
    .get();
  return [
    ...new Set(
      snap.docs
        .map((d) => d.data())
        .filter(
          (r) =>
            r.uid !== frete.clienteUid &&
            (!r.cidadeOrigem || r.cidadeOrigem === frete.cidadeOrigem) &&
            (!r.cidadeDestino || r.cidadeDestino === frete.cidadeDestino),
        )
        .map((r) => r.uid as string),
    ),
  ];
}

/**
 * Avisa os motoristas da rota quando um frete sai. O Motorista Pro recebe na
 * hora; os outros ficam na fila e recebem depois de MINUTOS_ALERTA_ANTECIPADO
 * (quem envia a fila é a rota /api/cron/alertas, chamada de 5 em 5 minutos).
 */
export async function avisarMotoristasDaRota(frete: FreteAviso) {
  const db = getAdminDb();
  const uids = await motoristasDaRota(frete);
  if (!uids.length) return;
  // O anunciante vê em Meus fretes quantos motoristas receberam o alerta.
  await db
    .collection(COLLECTIONS.fretes)
    .doc(frete.id)
    .update({ alertados: uids.length })
    .catch(() => {});

  const perfis = await db.getAll(...uids.map((u) => db.collection(COLLECTIONS.users).doc(u)));
  const pro = new Set(perfis.filter((d) => d.exists && isPremium(planoEfetivo(d.data()!))).map((d) => d.id));
  const agora = uids.filter((u) => pro.has(u));
  const depois = uids.filter((u) => !pro.has(u));

  await avisar(agora, avisoDoFrete(frete));
  if (depois.length) {
    await db.collection(COLLECTIONS.alertasPendentes).add({
      freteId: frete.id,
      uids: depois,
      aviso: avisoDoFrete(frete),
      enviarEm: Timestamp.fromMillis(Date.now() + MINUTOS_ALERTA_ANTECIPADO * 60_000),
      criadoEm: FieldValue.serverTimestamp(),
    });
  }
}

/** Avisa todos os motoristas da rota de uma vez (frete impulsionado). */
export async function avisarTodosDaRota(frete: FreteAviso) {
  await avisar(await motoristasDaRota(frete), avisoDoFrete(frete));
}

let ultimaVarredura = 0;

/**
 * Roda a fila sem atrasar quem fez o pedido: chamada depois da resposta em
 * rotas que o site usa toda hora. No máximo uma vez por minuto por servidor.
 */
export function varrerFilaDeAlertas() {
  if (Date.now() - ultimaVarredura < 60_000) return Promise.resolve(0);
  ultimaVarredura = Date.now();
  return enviarAlertasPendentes().catch((e) => {
    console.error("Erro na fila de alertas:", e);
    return 0;
  });
}

/** Envia os avisos da fila que já passaram do tempo. Devolve quantos lotes saíram. */
export async function enviarAlertasPendentes() {
  const db = getAdminDb();
  const snap = await db
    .collection(COLLECTIONS.alertasPendentes)
    .where("enviarEm", "<=", Timestamp.now())
    .limit(40)
    .get();
  let enviados = 0;
  for (const d of snap.docs) {
    const p = d.data();
    // Frete que já saiu do ar não gera aviso.
    const frete = (await db.collection(COLLECTIONS.fretes).doc(p.freteId).get()).data();
    if (frete?.status === "ativo") {
      await avisar(p.uids ?? [], p.aviso);
      enviados++;
    }
    await d.ref.delete();
  }
  return enviados;
}
