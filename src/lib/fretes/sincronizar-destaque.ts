import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

/**
 * Liga ou desliga o destaque dos fretes ativos de quem anunciou, quando o
 * plano Pro começa ou termina. O impulso avulso (destaqueAte) não é mexido.
 */
export async function sincronizarDestaque(uid: string, ligado: boolean) {
  const db = getAdminDb();
  const snap = await db
    .collection(COLLECTIONS.fretes)
    .where("clienteUid", "==", uid)
    .where("status", "==", "ativo")
    .limit(400)
    .get();
  const mudar = snap.docs.filter((d) => !!d.data().destaque !== ligado);
  if (!mudar.length) return;
  const lote = db.batch();
  for (const d of mudar) lote.update(d.ref, { destaque: ligado });
  await lote.commit();
}
