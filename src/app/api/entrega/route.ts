import { randomBytes } from "crypto";
import { NextRequest, NextResponse, after } from "next/server";
import { varrerFilaDeAlertas } from "@/lib/alertas/enviar";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { ETAPAS, type EtapaEntrega } from "@/lib/entregas/etapas";
import { paraMs } from "@/lib/assinaturas/vencimento";
import { avisar } from "@/lib/alertas/enviar";
import { varrerAvisosDnit } from "@/lib/rodovias/dnit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Confere quem chama e devolve o frete e o papel (motorista ou cliente).
 * Pela conversa do chat (conversaId) ou direto pelo frete (freteId), para
 * quem combinou pelo WhatsApp.
 */
async function contexto(req: NextRequest, alvo: { conversaId?: string | null; freteId?: string | null }) {
  const authHeader = req.headers.get("authorization") ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) return { erro: "Não autenticado.", status: 401 } as const;
  const { uid } = await getAdminAuth().verifyIdToken(idToken);
  const db = getAdminDb();

  let freteId = "";
  let conversaId: string | null = null;
  if (alvo.conversaId) {
    const conv = (await db.collection(COLLECTIONS.conversas).doc(alvo.conversaId).get()).data();
    if (!conv || !(conv.participantes ?? []).includes(uid) || !conv.freteId) {
      return { erro: "Conversa inválida.", status: 403 } as const;
    }
    freteId = conv.freteId as string;
    conversaId = alvo.conversaId;
  } else if (alvo.freteId && alvo.freteId.length < 64) {
    freteId = alvo.freteId;
  } else {
    return { erro: "Frete inválido.", status: 400 } as const;
  }

  const freteRef = db.collection(COLLECTIONS.fretes).doc(freteId);
  const frete = (await freteRef.get()).data();
  if (!frete) return { erro: "Frete não encontrado.", status: 404 } as const;
  const papel = frete.clienteUid === uid ? "cliente" : "motorista";

  // Sem conversa, o motorista só entra se o frete foi fechado com ele.
  if (!conversaId && papel === "motorista") {
    const e = (await db.collection(COLLECTIONS.entregas).doc(freteId).get()).data();
    if (!e || e.motoristaUid !== uid) return { erro: "Este frete não foi fechado com você.", status: 403 } as const;
  }
  return { db, uid, freteId, conversaId, frete, papel } as const;
}

/** Link para a pessoa voltar à entrega: a conversa, se houver, ou a lista certa. */
function linkDaEntrega(conversaId: string | null, papel: "cliente" | "motorista") {
  if (conversaId) return `/mensagens/${conversaId}`;
  return papel === "cliente" ? "/meus-fretes" : "/viagens";
}

function resposta(d: FirebaseFirestore.DocumentData | undefined, freteId: string, souDaEntrega: boolean) {
  if (!d) return { entrega: null };
  const etapas: Record<string, number> = {};
  for (const e of ETAPAS) {
    const v = paraMs(d[e.id]);
    if (v) etapas[e.id] = v;
  }
  return {
    entrega: {
      motoristaUid: d.motoristaUid,
      motoristaNome: d.motoristaNome,
      etapas,
      link: souDaEntrega ? `/acompanhar/${freteId}?t=${d.token}` : null,
    },
  };
}

/** Situação da entrega do frete desta conversa. */
export async function GET(req: NextRequest) {
  try {
    const c = await contexto(req, {
      conversaId: req.nextUrl.searchParams.get("conversaId"),
      freteId: req.nextUrl.searchParams.get("freteId"),
    });
    if ("erro" in c) return NextResponse.json({ erro: c.erro }, { status: c.status });
    const d = (await c.db.collection(COLLECTIONS.entregas).doc(c.freteId).get()).data();
    // A entrega é de um motorista só; outro motorista não vê a de ninguém.
    if (d && c.papel === "motorista" && d.motoristaUid !== c.uid) {
      return NextResponse.json({ entrega: null, outroMotorista: true });
    }
    return NextResponse.json(resposta(d, c.freteId, true));
  } catch (e) {
    console.error("Erro entrega GET:", e);
    return NextResponse.json({ erro: "Falha ao carregar." }, { status: 500 });
  }
}

/** Motorista marca uma etapa: carregado, em viagem ou entregue. */
export async function POST(req: NextRequest) {
  try {
    const { conversaId, freteId, etapa, fecharCom, desfazer } = (await req.json().catch(() => ({}))) as {
      conversaId?: string;
      freteId?: string;
      etapa?: EtapaEntrega;
      fecharCom?: string;
      desfazer?: boolean;
    };
    const c = await contexto(req, { conversaId, freteId });
    if ("erro" in c) return NextResponse.json({ erro: c.erro }, { status: c.status });

    // Quem anunciou fecha o frete com um motorista (combinado pelo WhatsApp ou chat).
    if (c.papel === "cliente" && (fecharCom || desfazer)) {
      return fecharOuDesfazer(c, fecharCom ?? null, !!desfazer);
    }
    if (c.papel !== "motorista") {
      return NextResponse.json({ erro: "Só o motorista marca as etapas." }, { status: 403 });
    }
    const idx = ETAPAS.findIndex((e) => e.id === etapa);
    if (idx < 0) return NextResponse.json({ erro: "Etapa inválida." }, { status: 400 });

    const ref = c.db.collection(COLLECTIONS.entregas).doc(c.freteId);
    const atual = (await ref.get()).data();
    if (atual && atual.motoristaUid !== c.uid) {
      return NextResponse.json({ erro: "Este frete já está com outro motorista." }, { status: 409 });
    }
    if (!atual && c.frete.status !== "ativo") {
      return NextResponse.json({ erro: "Este frete não está mais ativo." }, { status: 400 });
    }
    // Não pula etapa: precisa ter marcado a anterior.
    if (idx > 0 && !atual?.[ETAPAS[idx - 1].id]) {
      return NextResponse.json({ erro: `Marque "${ETAPAS[idx - 1].rotulo}" antes.` }, { status: 400 });
    }

    const [perfil, moto] = await Promise.all([
      c.db.collection(COLLECTIONS.users).doc(c.uid).get(),
      c.db.collection(COLLECTIONS.motoristas).doc(c.uid).get(),
    ]);
    await ref.set(
      {
        freteId: c.freteId,
        clienteUid: c.frete.clienteUid,
        motoristaUid: c.uid,
        motoristaNome: perfil.data()?.nomeCompleto ?? "Motorista",
        placa: moto.data()?.placa ?? "",
        rota: `${c.frete.cidadeOrigem}/${c.frete.estadoOrigem} → ${c.frete.cidadeDestino}/${c.frete.estadoDestino}`,
        carga: c.frete.descricaoCarga ?? "",
        token: atual?.token ?? randomBytes(12).toString("base64url"),
        [ETAPAS[idx].id]: atual?.[ETAPAS[idx].id] ?? FieldValue.serverTimestamp(),
        atualizadoEm: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    // Avisa o cliente (central de avisos e celular).
    await avisar([c.frete.clienteUid], {
      titulo: `Carga ${ETAPAS[idx].rotulo.toLowerCase()}`,
      corpo: `${perfil.data()?.nomeCompleto ?? "O motorista"} marcou "${ETAPAS[idx].rotulo}" no frete ${c.frete.cidadeOrigem} → ${c.frete.cidadeDestino}.`,
      href: linkDaEntrega(c.conversaId, "cliente"),
    }).catch(() => {});

    const d = (await ref.get()).data();
    return NextResponse.json(resposta(d, c.freteId, true));
  } catch (e) {
    console.error("Erro entrega POST:", e);
    return NextResponse.json({ erro: "Falha ao marcar a etapa." }, { status: 500 });
  }
}

/** Distância em metros entre dois pontos (fórmula de haversine). */
function metros(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(h));
}

const MAX_TRILHA = 150;

/**
 * Motorista manda a posição do celular enquanto a carga está em viagem.
 * Corpo: { conversaId, lat, lon, precisao } ou { conversaId, parar: true }.
 */
export async function PUT(req: NextRequest) {
  // Aproveita a visita para soltar os alertas de frete que estavam na fila.
  after(varrerFilaDeAlertas);
  after(varrerAvisosDnit);
  try {
    const corpo = (await req.json().catch(() => ({}))) as {
      conversaId?: string;
      freteId?: string;
      lat?: number;
      lon?: number;
      precisao?: number;
      parar?: boolean;
    };
    const c = await contexto(req, { conversaId: corpo.conversaId, freteId: corpo.freteId });
    if ("erro" in c) return NextResponse.json({ erro: c.erro }, { status: c.status });
    const ref = c.db.collection(COLLECTIONS.entregas).doc(c.freteId);
    const atual = (await ref.get()).data();
    if (!atual || atual.motoristaUid !== c.uid) {
      return NextResponse.json({ erro: "Só o motorista desta entrega manda a localização." }, { status: 403 });
    }

    if (corpo.parar) {
      await ref.set({ compartilhando: false }, { merge: true });
      return NextResponse.json({ ok: true });
    }
    if (!atual.em_viagem || atual.entregue) {
      return NextResponse.json({ erro: "A localização vale só enquanto a carga está em viagem." }, { status: 400 });
    }

    const lat = Number(corpo.lat);
    const lon = Number(corpo.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return NextResponse.json({ erro: "Posição inválida." }, { status: 400 });
    }
    // Brasil e arredores: evita lixo e posição falsa muito fora.
    if (lat > 6 || lat < -35 || lon > -28 || lon < -75) {
      return NextResponse.json({ erro: "Posição fora do Brasil." }, { status: 400 });
    }

    const agora = Date.now();
    const ultima = paraMs(atual.posicao?.em) ?? 0;
    // No máximo uma gravação a cada 40 segundos.
    if (agora - ultima < 40_000) return NextResponse.json({ ok: true, ignorado: true });

    const ponto = { lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5 };
    const trilha: { lat: number; lon: number }[] = Array.isArray(atual.trilha) ? atual.trilha : [];
    const ultimoPonto = trilha.at(-1);
    // Só guarda no trajeto quando andou pelo menos 300 m.
    const novaTrilha = !ultimoPonto || metros(ultimoPonto, ponto) >= 300 ? [...trilha, ponto].slice(-MAX_TRILHA) : trilha;

    await ref.set(
      {
        posicao: {
          ...ponto,
          precisao: Math.min(Math.round(Number(corpo.precisao) || 0), 100000),
          em: FieldValue.serverTimestamp(),
        },
        trilha: novaTrilha,
        compartilhando: true,
      },
      { merge: true },
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Erro entrega PUT:", e);
    return NextResponse.json({ erro: "Falha ao enviar a localização." }, { status: 500 });
  }
}

type Contexto = Exclude<Awaited<ReturnType<typeof contexto>>, { erro: string }>;

/**
 * Fecha o frete com um motorista que demonstrou interesse, ou desfaz antes da
 * coleta. O motorista recebe um aviso e passa a marcar as etapas em Viagens.
 */
async function fecharOuDesfazer(c: Contexto, motoristaUid: string | null, desfazer: boolean) {
  const ref = c.db.collection(COLLECTIONS.entregas).doc(c.freteId);
  const atual = (await ref.get()).data();

  if (desfazer) {
    if (!atual) return NextResponse.json({ entrega: null });
    if (atual.carregado) {
      return NextResponse.json({ erro: "A carga já foi coletada; não dá para desfazer." }, { status: 400 });
    }
    await ref.delete();
    await avisar([atual.motoristaUid], {
      titulo: "Frete desfeito",
      corpo: `Quem anunciou desfez o frete ${c.frete.cidadeOrigem} → ${c.frete.cidadeDestino}.`,
      href: "/viagens",
    }).catch(() => {});
    return NextResponse.json({ entrega: null });
  }

  if (c.frete.status !== "ativo") {
    return NextResponse.json({ erro: "Este frete não está mais ativo." }, { status: 400 });
  }
  if (atual && atual.motoristaUid !== motoristaUid) {
    return NextResponse.json({ erro: "Este frete já foi fechado com outro motorista. Desfaça antes." }, { status: 409 });
  }
  if (!motoristaUid || motoristaUid === c.uid) {
    return NextResponse.json({ erro: "Escolha o motorista." }, { status: 400 });
  }
  // Só fecha com quem demonstrou interesse (WhatsApp ou chat).
  const [interesse, conversa] = await Promise.all([
    c.db.collection(COLLECTIONS.interessados).doc(`${c.freteId}_${motoristaUid}`).get(),
    c.db.collection(COLLECTIONS.conversas).where("freteId", "==", c.freteId).limit(300).get(),
  ]);
  const conversou = conversa.docs.some((d) => (d.data().participantes ?? []).includes(motoristaUid));
  if (!interesse.exists && !conversou) {
    return NextResponse.json({ erro: "Este motorista não chamou sobre este frete." }, { status: 400 });
  }

  const [perfil, moto] = await Promise.all([
    c.db.collection(COLLECTIONS.users).doc(motoristaUid).get(),
    c.db.collection(COLLECTIONS.motoristas).doc(motoristaUid).get(),
  ]);
  await ref.set(
    {
      freteId: c.freteId,
      clienteUid: c.frete.clienteUid,
      motoristaUid,
      motoristaNome: perfil.data()?.nomeCompleto ?? "Motorista",
      placa: moto.data()?.placa ?? "",
      rota: `${c.frete.cidadeOrigem}/${c.frete.estadoOrigem} → ${c.frete.cidadeDestino}/${c.frete.estadoDestino}`,
      carga: c.frete.descricaoCarga ?? "",
      token: atual?.token ?? randomBytes(12).toString("base64url"),
      fechadoEm: atual?.fechadoEm ?? FieldValue.serverTimestamp(),
      atualizadoEm: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  await avisar([motoristaUid], {
    titulo: "Frete fechado com você",
    corpo: `${c.frete.cidadeOrigem} → ${c.frete.cidadeDestino}. Em Viagens, marque as etapas e veja os fretes de volta saindo de ${c.frete.cidadeDestino}.`,
    href: "/viagens",
  }).catch(() => {});

  const d = (await ref.get()).data();
  return NextResponse.json(resposta(d, c.freteId, true));
}
