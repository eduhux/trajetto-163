import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { isPremium } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import {
  ANOS_DISPONIVEIS,
  CCLASSTRIB_INTEGRAL,
  CST_INTEGRAL,
  NBS_FRETE_RODOVIARIO,
  aliquotasDoAno,
  type RegimeTributario,
} from "@/config/tributos";
import { calcularFrete, type ModoCalculo } from "@/lib/tributos/calculo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Calculadora oficial da Receita Federal (ambiente piloto, gratuito, sem chave). */
const RECEITA_API =
  "https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora/regime-geral";

/** Campo Grande/MS: o município só identifica a operação, não muda a alíquota nominal. */
const MUNICIPIO_PADRAO = 5002704;

const MODOS: ModoCalculo[] = ["recebo", "cobrar"];
const REGIMES_OK: RegimeTributario[] = ["regular", "simples", "autonomo"];

interface RespostaReceita {
  total?: {
    tribCalc?: {
      IBSCBSTot?: {
        gIBS?: { vIBS?: string };
        gCBS?: { vCBS?: string };
      };
    };
  };
  objetos?: { tribCalc?: { IBSCBS?: { memoriaCalculo?: { cbs?: string } } } }[];
}

/** Pergunta à Receita. Qualquer falha devolve null e o site usa a própria conta. */
async function conferirNaReceita(ano: number, base: number) {
  const a = aliquotasDoAno(ano);
  const corpo = {
    id: `trajetto-${Date.now()}`,
    versao: "1.0.0",
    dhFatoGerador: `${ano}-03-02T12:00:00-03:00`,
    municipio: MUNICIPIO_PADRAO,
    uf: "MS",
    itens: [
      {
        numero: 1,
        nbs: NBS_FRETE_RODOVIARIO,
        cst: CST_INTEGRAL,
        cClassTrib: CCLASSTRIB_INTEGRAL,
        baseCalculo: base,
        quantidade: 1,
        unidade: "UN",
        aliquotasNominais: {
          cbs: a.cbs,
          ibsEstadual: a.ibsEstadual,
          ibsMunicipal: a.ibsMunicipal,
        },
      },
    ],
  };

  try {
    const res = await fetch(RECEITA_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as RespostaReceita;
    const tot = json.total?.tribCalc?.IBSCBSTot;
    const cbs = Number(tot?.gCBS?.vCBS);
    const ibs = Number(tot?.gIBS?.vIBS);
    if (!Number.isFinite(cbs) || !Number.isFinite(ibs)) return null;
    return {
      cbs,
      ibs,
      memoria: json.objetos?.[0]?.tribCalc?.IBSCBS?.memoriaCalculo?.cbs ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * Frete líquido (Premium): calcula CBS e IBS de um frete.
 * A conta é feita aqui e, quando dá, conferida com a calculadora da Receita.
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) {
      return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    }
    const decoded = await getAdminAuth().verifyIdToken(idToken);

    const perfil = await getAdminDb().collection(COLLECTIONS.users).doc(decoded.uid).get();
    if (!perfil.exists || !isPremium(planoEfetivo(perfil.data() ?? {}))) {
      return NextResponse.json(
        { erro: "O Frete líquido é exclusivo do plano Premium.", motivo: "premium" },
        { status: 403 },
      );
    }

    const corpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const modo = corpo?.modo as ModoCalculo;
    const regime = corpo?.regime as RegimeTributario;
    const ano = Number(corpo?.ano);
    const valor = Number(corpo?.valor);
    const personalizadaBruta = corpo?.aliquotaPersonalizada;
    const aliquotaPersonalizada =
      personalizadaBruta === null || personalizadaBruta === undefined || personalizadaBruta === ""
        ? null
        : Number(personalizadaBruta);

    if (
      !MODOS.includes(modo) ||
      !REGIMES_OK.includes(regime) ||
      !ANOS_DISPONIVEIS.includes(ano) ||
      !Number.isFinite(valor) ||
      valor <= 0 ||
      valor > 10_000_000 ||
      (aliquotaPersonalizada !== null &&
        (!Number.isFinite(aliquotaPersonalizada) ||
          aliquotaPersonalizada < 0 ||
          aliquotaPersonalizada > 100))
    ) {
      return NextResponse.json({ erro: "Confira os valores informados." }, { status: 400 });
    }

    const resultado = calcularFrete({ modo, valor, ano, regime, aliquotaPersonalizada });

    // A Receita só aceita alíquotas nominais a partir de 2027 e só faz sentido no regime normal.
    let fonte: "receita" | "trajetto" = "trajetto";
    let memoria: string | null = null;
    if (regime === "regular" && aliquotaPersonalizada === null && ano >= 2027) {
      const oficial = await conferirNaReceita(ano, resultado.liquido);
      if (
        oficial &&
        Math.abs(oficial.cbs - resultado.cbs) <= 0.02 &&
        Math.abs(oficial.ibs - resultado.ibs) <= 0.02
      ) {
        fonte = "receita";
        memoria = oficial.memoria;
      }
    }

    return NextResponse.json({ resultado, fonte, memoria });
  } catch (e) {
    console.error("[tributos/frete]", e);
    return NextResponse.json({ erro: "Não foi possível calcular agora." }, { status: 500 });
  }
}
