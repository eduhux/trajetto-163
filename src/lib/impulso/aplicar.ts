import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { avisar, avisarTodosDaRota } from "@/lib/alertas/enviar";
import { formatCurrencyBRL } from "@/lib/utils";

const DIA = 24 * 60 * 60 * 1000;

/**
 * Pagamento do impulso aprovado: liga o destaque do frete e avisa os
 * motoristas da rota. Roda uma vez só por pagamento, mesmo se o Mercado Pago
 * mandar o aviso de novo.
 */
export async function aplicarImpulso(pagamentoId: string, mpPagamentoId: string, valorPago: number) {
  const db = getAdminDb();
  const pagRef = db.collection(COLLECTIONS.pagamentos).doc(pagamentoId);

  const resultado = await db.runTransaction(async (tx) => {
    const pag = (await tx.get(pagRef)).data();
    if (!pag || pag.tipo !== "impulso" || pag.status === "aprovado") return null;
    if (valorPago + 0.001 < Number(pag.valor)) return null; // valor menor que o cobrado: não libera
    const freteRef = db.collection(COLLECTIONS.fretes).doc(pag.freteId);
    const frete = (await tx.get(freteRef)).data();
    if (!frete) return null;
    const base = Math.max(Date.now(), Number(frete.destaqueAte) || 0);
    const ate = base + Number(pag.dias || 3) * DIA;
    tx.update(freteRef, { destaqueAte: ate });
    tx.update(pagRef, { status: "aprovado", mpPagamentoId, aprovadoEm: FieldValue.serverTimestamp(), destaqueAte: ate });
    return { frete: { id: freteRef.id, ...frete }, uid: pag.uid as string, ate };
  });
  if (!resultado) return;

  const f = resultado.frete as Record<string, unknown> & { id: string };
  await avisarTodosDaRota({
    id: f.id,
    clienteUid: String(f.clienteUid),
    estadoOrigem: String(f.estadoOrigem),
    cidadeOrigem: String(f.cidadeOrigem),
    estadoDestino: String(f.estadoDestino),
    cidadeDestino: String(f.cidadeDestino),
    descricaoCarga: String(f.descricaoCarga),
    valorTexto: f.valorACombinar ? "Valor a combinar" : formatCurrencyBRL(Number(f.valorFrete) || 0),
    urgente: true,
  }).catch(() => {});
  await avisar([resultado.uid], {
    titulo: "Frete impulsionado",
    corpo: `${f.cidadeOrigem} → ${f.cidadeDestino} está no topo da busca até ${new Date(resultado.ate).toLocaleString("pt-BR", { timeZone: "America/Campo_Grande", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}.`,
    href: "/meus-fretes",
  }).catch(() => {});
}
