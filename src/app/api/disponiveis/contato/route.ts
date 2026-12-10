import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { avisar } from "@/lib/alertas/enviar";
import { paraMs } from "@/lib/assinaturas/vencimento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Quem tem carga chama o motorista do anúncio no WhatsApp. O motorista recebe um aviso. */
export async function POST(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Entre na sua conta." }, { status: 401 });
    const decoded = await getAdminAuth().verifyIdToken(t);
    if (!decoded.email_verified) {
      return NextResponse.json({ erro: "Confirme o seu e-mail antes de chamar o motorista." }, { status: 403 });
    }
    const { id } = (await req.json().catch(() => ({}))) as { id?: string };
    const db = getAdminDb();
    const ref = db.collection(COLLECTIONS.disponiveis).doc(String(id || "-"));
    const anuncio = (await ref.get()).data();
    if (!anuncio || anuncio.status !== "ativo" || (paraMs(anuncio.expiraEm) ?? 0) < Date.now()) {
      return NextResponse.json({ erro: "Este anúncio saiu do ar." }, { status: 400 });
    }
    if (anuncio.uid === decoded.uid) return NextResponse.json({ erro: "Este anúncio é seu." }, { status: 400 });

    const [eu, motorista] = await Promise.all([
      db.collection(COLLECTIONS.users).doc(decoded.uid).get(),
      db.collection(COLLECTIONS.users).doc(anuncio.uid).get(),
    ]);
    if (!eu.exists || eu.data()?.suspenso === true) return NextResponse.json({ erro: "Conta indisponível." }, { status: 403 });

    let d = String(motorista.data()?.telefone ?? "").replace(/\D/g, "");
    if (d.length === 10 || d.length === 11) d = `55${d}`;
    if (d.length < 12) return NextResponse.json({ erro: "O motorista não tem WhatsApp válido no cadastro." }, { status: 400 });
    const texto = `Olá! Vi no Trajjeto 163 que seu caminhão está disponível em ${anuncio.cidadeOrigem}/${anuncio.ufOrigem}. Tenho uma carga, podemos conversar?`;

    // Conta e avisa só no primeiro contato de cada pessoa.
    const contatoRef = ref.collection("contatos").doc(decoded.uid);
    const novo = !(await contatoRef.get()).exists;
    if (novo) {
      await contatoRef.set({ uid: decoded.uid, nome: eu.data()?.nomeCompleto ?? "", em: FieldValue.serverTimestamp() });
      await ref.update({ contatos: FieldValue.increment(1) });
      await avisar([anuncio.uid], {
        titulo: "Chamaram você pelo caminhão disponível",
        corpo: `${eu.data()?.nomeCompleto ?? "Uma empresa"} viu seu anúncio em ${anuncio.cidadeOrigem} e chamou no WhatsApp.`,
        href: "/disponivel",
      }).catch(() => {});
    }
    return NextResponse.json({ link: `https://wa.me/${d}?text=${encodeURIComponent(texto)}` });
  } catch (e) {
    console.error("Erro contato disponivel:", e);
    return NextResponse.json({ erro: "Não foi possível abrir o WhatsApp." }, { status: 500 });
  }
}
