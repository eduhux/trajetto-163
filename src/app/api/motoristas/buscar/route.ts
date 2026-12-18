import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface MotoristaEncontrado {
  uid: string;
  nome: string;
  cidade: string;
  estado: string;
  veiculo: string;
  placa: string | null;
  verificado: boolean;
  nota: number;
  avaliacoes: number;
}

const normal = (s: string) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

let cache: { em: number; lista: { uid: string; nome: string; nomeN: string; tel: string; cidade: string; estado: string }[] } | null = null;

/**
 * Busca motoristas cadastrados pelo nome, telefone ou placa, para a empresa
 * finalizar um frete em nome de quem fez a viagem. Só para contas de empresa.
 * Não devolve telefone; a placa só aparece quando a busca foi pela placa.
 */
export async function GET(req: NextRequest) {
  try {
    const h = req.headers.get("authorization") ?? "";
    const t = h.startsWith("Bearer ") ? h.slice(7) : "";
    if (!t) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    const { uid } = await getAdminAuth().verifyIdToken(t);
    const db = getAdminDb();
    const eu = (await db.collection(COLLECTIONS.users).doc(uid).get()).data();
    if (!eu || (eu.tipoConta === "motorista" && !eu.admin)) {
      return NextResponse.json({ erro: "Disponível para contas de empresa." }, { status: 403 });
    }

    const q = String(req.nextUrl.searchParams.get("q") ?? "").slice(0, 60);
    const qn = normal(q);
    const digitos = q.replace(/\D/g, "");
    const placaQ = q.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (qn.length < 3) return NextResponse.json({ motoristas: [] });

    if (!cache || Date.now() - cache.em > 120_000) {
      const snap = await db
        .collection(COLLECTIONS.users)
        .where("tipoConta", "==", "motorista")
        .select("nomeCompleto", "telefone", "cidade", "estado", "suspenso")
        .limit(5000)
        .get();
      cache = {
        em: Date.now(),
        lista: snap.docs
          .filter((d) => d.data().suspenso !== true)
          .map((d) => {
            const x = d.data();
            return {
              uid: d.id,
              nome: x.nomeCompleto ?? "Motorista",
              nomeN: normal(x.nomeCompleto ?? ""),
              tel: String(x.telefone ?? "").replace(/\D/g, ""),
              cidade: x.cidade ?? "",
              estado: x.estado ?? "",
            };
          }),
      };
    }

    // Nome: todas as palavras digitadas precisam aparecer. Telefone: 8+ dígitos no fim do número.
    const palavras = qn.split(/\s+/).filter(Boolean);
    let achados = cache.lista.filter(
      (m) =>
        (palavras.length && palavras.every((p) => m.nomeN.includes(p))) ||
        (digitos.length >= 8 && m.tel.endsWith(digitos.slice(-11))),
    );
    let porPlaca = new Set<string>();
    if (placaQ.length >= 7) {
      const s = await db.collection(COLLECTIONS.motoristas).where("placa", "in", [placaQ, `${placaQ.slice(0, 3)}-${placaQ.slice(3)}`]).limit(5).get();
      porPlaca = new Set(s.docs.map((d) => d.id));
      const extra = cache.lista.filter((m) => porPlaca.has(m.uid) && !achados.includes(m));
      achados = [...extra, ...achados];
    }
    achados = achados.filter((m) => m.uid !== uid).slice(0, 8);
    if (!achados.length) return NextResponse.json({ motoristas: [] });

    const fichas = await db.getAll(...achados.map((m) => db.collection(COLLECTIONS.motoristas).doc(m.uid)));
    const motoristas: MotoristaEncontrado[] = achados.map((m, i) => {
      const f = fichas[i].data() ?? {};
      return {
        uid: m.uid,
        nome: m.nome,
        cidade: m.cidade,
        estado: m.estado,
        veiculo: String(f.tipoVeiculo ?? ""),
        placa: porPlaca.has(m.uid) ? String(f.placa ?? "").toUpperCase() : null,
        verificado: f.verificado === true,
        nota: Number(f.avaliacaoMedia ?? 0),
        avaliacoes: Number(f.totalAvaliacoes ?? 0),
      };
    });
    return NextResponse.json({ motoristas });
  } catch (e) {
    console.error("Erro na busca de motoristas:", e);
    return NextResponse.json({ erro: "Não foi possível buscar." }, { status: 500 });
  }
}
