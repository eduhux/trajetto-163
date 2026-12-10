import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { isPremium } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";

/** O selo só aparece enquanto a pessoa estiver aprovada E com o plano Pro em dia. */
export function temSeloAtivo(selo: FirebaseFirestore.DocumentData | undefined, perfil: FirebaseFirestore.DocumentData | undefined) {
  return selo?.status === "aprovado" && !!perfil && isPremium(planoEfetivo(perfil));
}

/** Quais destes usuários têm o Selo Profissional valendo agora. */
export async function selosAtivos(uids: string[]) {
  const unicos = [...new Set(uids)].filter(Boolean);
  if (!unicos.length) return new Set<string>();
  const db = getAdminDb();
  const [selos, perfis] = await Promise.all([
    db.getAll(...unicos.map((u) => db.collection(COLLECTIONS.selos).doc(u))),
    db.getAll(...unicos.map((u) => db.collection(COLLECTIONS.users).doc(u))),
  ]);
  const ativos = new Set<string>();
  unicos.forEach((u, i) => {
    if (temSeloAtivo(selos[i].data(), perfis[i].data())) ativos.add(u);
  });
  return ativos;
}
