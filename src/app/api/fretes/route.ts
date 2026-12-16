import { NextRequest, NextResponse, after } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { regrasDoPlano } from "@/config/planos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import { publicarFreteSchema } from "@/lib/validations";
import { avisarMotoristasDaRota, varrerFilaDeAlertas } from "@/lib/alertas/enviar";
import { varrerAvisosDnit } from "@/lib/rodovias/dnit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Contador de publicacoes por usuario e mes. So o servidor le e escreve. */
const COLECAO_USO = "uso_publicacoes";

/** Ano e mes no horario de Brasilia, ex.: { ano: 2026, mes: 12 }. */
function mesAtualBrasil() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const ano = Number(partes.find((p) => p.type === "year")?.value);
  const mes = Number(partes.find((p) => p.type === "month")?.value);
  return { ano, mes };
}

/** Data de coleta (YYYY-MM-DD) gravada ao meio-dia de Brasilia, sem virar de dia. */
function dataColetaTimestamp(iso: string): Timestamp {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return Timestamp.fromDate(new Date(Date.UTC(ano, (mes ?? 1) - 1, dia ?? 1, 15, 0, 0)));
}

/**
 * Publica um frete pelo servidor. Aqui ficam as regras que o navegador nao
 * pode burlar: conta suspensa, limite mensal do plano e destaque.
 */
export async function POST(req: NextRequest) {
  // Aproveita a visita para soltar os alertas de frete que estavam na fila.
  after(varrerFilaDeAlertas);
  after(varrerAvisosDnit);
  try {
    // 1) Autentica.
    const authHeader = req.headers.get("authorization") ?? "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!idToken) {
      return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
    }
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const uid = decoded.uid;
    if (decoded.email_verified !== true) {
      return NextResponse.json(
        { erro: "Confirme seu e-mail para publicar fretes.", motivo: "email" },
        { status: 403 },
      );
    }

    // 2) Valida os dados do formulario.
    const corpo = await req.json().catch(() => null);
    const parsed = publicarFreteSchema.safeParse(corpo);
    if (!parsed.success) {
      return NextResponse.json(
        { erro: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 },
      );
    }
    const input = parsed.data;

    const db = getAdminDb();
    const userRef = db.collection(COLLECTIONS.users).doc(uid);
    const { ano, mes } = mesAtualBrasil();
    const usoRef = db.collection(COLECAO_USO).doc(`${uid}_${ano}-${String(mes).padStart(2, "0")}`);

    // Fretes deste mes publicados antes do contador existir (contas antigas).
    const inicioMes = Timestamp.fromDate(new Date(Date.UTC(ano, mes - 1, 1, 3, 0, 0)));
    const usoInicial = await db
      .collection(COLLECTIONS.fretes)
      .where("clienteUid", "==", uid)
      .get()
      .then((s) =>
        s.docs.filter((d) => {
          const c = d.data().criadoEm;
          return c instanceof Timestamp && c.toMillis() >= inicioMes.toMillis();
        }).length,
      );

    // 3) Confere e grava tudo numa transacao, para dois envios ao mesmo tempo
    //    nao passarem do limite.
    const freteRef = db.collection(COLLECTIONS.fretes).doc();
    const resultado = await db.runTransaction(async (tx) => {
      const [userSnap, usoSnap] = await Promise.all([tx.get(userRef), tx.get(usoRef)]);
      if (!userSnap.exists) return { erro: "PERFIL", status: 403 } as const;

      const perfil = userSnap.data()!;
      if (perfil.suspenso === true) return { erro: "SUSPENSO", status: 403 } as const;

      // Premium vencido conta como Gratuito, mesmo antes da conferencia diaria.
      const regras = regrasDoPlano(planoEfetivo(perfil));
      const usados = usoSnap.exists ? Number(usoSnap.data()!.total ?? 0) : usoInicial;

      if (regras.publicacoesPorMes !== Infinity && usados >= regras.publicacoesPorMes) {
        return { erro: "LIMITE", status: 403 } as const;
      }

      tx.set(freteRef, {
        clienteUid: uid,
        clienteNome: perfil.nomeCompleto ?? "Cliente",
        clienteFotoUrl: perfil.fotoPerfilUrl ?? null,
        estadoOrigem: input.estadoOrigem,
        estadoDestino: input.estadoDestino,
        cidadeOrigem: input.cidadeOrigem,
        cidadeDestino: input.cidadeDestino,
        descricaoCarga: input.descricaoCarga,
        pesoKg: input.pesoKg,
        volumeM3: input.volumeM3 ?? null,
        valorACombinar: !!input.valorACombinar,
        valorFrete: input.valorACombinar ? 0 : (input.valorFrete ?? 0),
        dataColeta: dataColetaTimestamp(input.dataColeta),
        observacoes: input.observacoes ?? null,
        urgencia: input.urgencia,
        veiculos: input.veiculos ?? [],
        status: "ativo",
        destaque: regras.destaqueAnuncios, // definido aqui, nunca pelo navegador
        visualizacoes: 0,
        contatosRecebidos: 0,
        motoristaUid: null,
        criadoEm: FieldValue.serverTimestamp(),
        atualizadoEm: FieldValue.serverTimestamp(),
      });
      tx.set(
        usoRef,
        { uid, ano, mes, total: usados + 1, atualizadoEm: FieldValue.serverTimestamp() },
        { merge: true },
      );
      // Mostrado na reputacao como "fretes publicados".
      tx.update(userRef, { totalFretesPublicados: FieldValue.increment(1) });
      return { ok: true } as const;
    });

    if (!("ok" in resultado)) {
      const mensagens = {
        PERFIL: "Complete o seu cadastro antes de publicar.",
        SUSPENSO: "Sua conta está suspensa. Fale com o suporte.",
        LIMITE: "Você atingiu o limite de publicações do mês.",
      } as const;
      return NextResponse.json(
        { erro: mensagens[resultado.erro], motivo: resultado.erro.toLowerCase() },
        { status: resultado.status },
      );
    }

    // Avisa os motoristas que acompanham essa rota (não atrasa a resposta se falhar).
    await avisarMotoristasDaRota({
      id: freteRef.id,
      clienteUid: uid,
      estadoOrigem: input.estadoOrigem,
      cidadeOrigem: input.cidadeOrigem,
      estadoDestino: input.estadoDestino,
      cidadeDestino: input.cidadeDestino,
      descricaoCarga: input.descricaoCarga,
      valorTexto: input.valorACombinar
        ? "valor a combinar"
        : `R$ ${Number(input.valorFrete ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
    }).catch((e) => console.error("Falha ao avisar motoristas:", e));

    return NextResponse.json({ id: freteRef.id });
  } catch (e) {
    console.error("Erro ao publicar frete:", e);
    return NextResponse.json({ erro: "Não foi possível publicar o frete." }, { status: 500 });
  }
}
