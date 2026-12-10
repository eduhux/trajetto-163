import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { paraMs } from "@/lib/assinaturas/vencimento";

export interface MensagemSuporte {
  id: string;
  autor: "usuario" | "admin" | "assistente";
  texto: string;
  em: number;
}

/** Últimas mensagens da conversa de suporte de uma pessoa (a conversa é o uid). */
export async function lerMensagens(uid: string, limite = 80): Promise<MensagemSuporte[]> {
  const snap = await getAdminDb()
    .collection(COLLECTIONS.suporte)
    .doc(uid)
    .collection("mensagens")
    .orderBy("em", "desc")
    .limit(limite)
    .get();
  return snap.docs
    .map((d) => {
      const x = d.data();
      return { id: d.id, autor: x.autor, texto: x.texto ?? "", em: paraMs(x.em) ?? 0 };
    })
    .reverse();
}
