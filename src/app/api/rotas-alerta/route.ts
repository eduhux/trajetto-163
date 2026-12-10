import { ESTADOS } from "@/types/common";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { COORDENADAS_CIDADES } from "@/lib/coordenadas-cidades";
import { regrasDoPlano } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Quantas rotas o plano da pessoa permite (gratuito 2, Pro 6). */
async function limiteDe(uid: string) {
  const perfil = (await getAdminDb().collection(COLLECTIONS.users).doc(uid).get()).data() ?? {};
  return regrasDoPlano(planoEfetivo(perfil)).rotasAlerta;
}
const UFS: string[] = ESTADOS;

async function quem(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) return null;
  return (await getAdminAuth().verifyIdToken(idToken)).uid;
}

async function listar(uid: string) {
  const s = await getAdminDb().collection(COLLECTIONS.rotasMotorista).where("uid", "==", uid).get();
  return s.docs.map((d) => {
    const r = d.data();
    return {
      id: d.id,
      ufOrigem: r.ufOrigem,
      cidadeOrigem: r.cidadeOrigem ?? null,
      ufDestino: r.ufDestino,
      cidadeDestino: r.cidadeDestino ?? null,
    };
  });
}

/** Rotas que o motorista quer acompanhar. */
export async function GET(req: NextRequest) {
  const uid = await quem(req).catch(() => null);
  if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  return NextResponse.json({ rotas: await listar(uid), limite: await limiteDe(uid) });
}

/** Cria uma rota. Cidade vazia = qualquer cidade daquele estado. */
export async function POST(req: NextRequest) {
  try {
    const uid = await quem(req);
    if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const b = (await req.json().catch(() => ({}))) as Record<string, string | null>;
    const ufOrigem = String(b.ufOrigem ?? "");
    const ufDestino = String(b.ufDestino ?? "");
    const cidadeOrigem = b.cidadeOrigem ? String(b.cidadeOrigem) : null;
    const cidadeDestino = b.cidadeDestino ? String(b.cidadeDestino) : null;
    if (!UFS.includes(ufOrigem) || !UFS.includes(ufDestino)) {
      return NextResponse.json({ erro: "Escolha os estados." }, { status: 400 });
    }
    if (
      (cidadeOrigem && !COORDENADAS_CIDADES[`${ufOrigem}|${cidadeOrigem}`]) ||
      (cidadeDestino && !COORDENADAS_CIDADES[`${ufDestino}|${cidadeDestino}`])
    ) {
      return NextResponse.json({ erro: "Cidade não encontrada." }, { status: 400 });
    }
    const atuais = await listar(uid);
    const limite = await limiteDe(uid);
    if (atuais.length >= limite) {
      return NextResponse.json(
        {
          erro:
            limite < 6
              ? `No plano gratuito você acompanha até ${limite} rotas. Com o Motorista Pro são 6.`
              : `Você pode acompanhar até ${limite} rotas.`,
          motivo: limite < 6 ? "pro" : undefined,
        },
        { status: 400 },
      );
    }
    if (
      atuais.some(
        (r) =>
          r.ufOrigem === ufOrigem &&
          r.ufDestino === ufDestino &&
          r.cidadeOrigem === cidadeOrigem &&
          r.cidadeDestino === cidadeDestino,
      )
    ) {
      return NextResponse.json({ erro: "Essa rota já está na sua lista." }, { status: 400 });
    }
    await getAdminDb().collection(COLLECTIONS.rotasMotorista).add({
      uid,
      ufOrigem,
      cidadeOrigem,
      ufDestino,
      cidadeDestino,
      criadoEm: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ rotas: await listar(uid), limite: await limiteDe(uid) });
  } catch (e) {
    console.error("Erro rota alerta:", e);
    return NextResponse.json({ erro: "Não foi possível salvar a rota." }, { status: 500 });
  }
}

/** Remove uma rota do próprio motorista. */
export async function DELETE(req: NextRequest) {
  const uid = await quem(req).catch(() => null);
  if (!uid) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const ref = getAdminDb().collection(COLLECTIONS.rotasMotorista).doc(id || "-");
  const r = (await ref.get()).data();
  if (!r || r.uid !== uid) return NextResponse.json({ erro: "Rota não encontrada." }, { status: 404 });
  await ref.delete();
  return NextResponse.json({ rotas: await listar(uid), limite: await limiteDe(uid) });
}
