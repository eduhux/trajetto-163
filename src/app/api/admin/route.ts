import { NextRequest, NextResponse } from "next/server";
import { sincronizarDestaque } from "@/lib/fretes/sincronizar-destaque";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { isPremium } from "@/config/planos";
import { planoEfetivo, paraMs } from "@/lib/assinaturas/vencimento";
import type { Plano } from "@/types";
import { avisar } from "@/lib/alertas/enviar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIA = 24 * 60 * 60 * 1000;

function ms(v: unknown): number {
  return paraMs(v) ?? 0;
}

/** Verifica o token e confirma que o usuário é admin (campo no doc). */
async function exigirAdmin(
  req: NextRequest,
): Promise<{ uid: string; nome: string } | NextResponse> {
  const authHeader = req.headers.get("authorization") ?? "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) {
    return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  }
  const { uid } = await getAdminAuth().verifyIdToken(idToken);
  const snap = await getAdminDb().collection(COLLECTIONS.users).doc(uid).get();
  if (!snap.exists || snap.data()!.admin !== true) {
    return NextResponse.json({ erro: "Acesso restrito." }, { status: 403 });
  }
  return { uid, nome: snap.data()!.nomeCompleto ?? "Admin" };
}

/** Grava no histórico quem fez o quê e quando. */
async function registrar(
  admin: { uid: string; nome: string },
  acao: string,
  alvoId: string,
  alvoNome: string,
  detalhe = "",
) {
  await getAdminDb().collection(COLLECTIONS.adminLogs).add({
    acao,
    alvoId,
    alvoNome,
    detalhe,
    adminUid: admin.uid,
    adminNome: admin.nome,
    em: FieldValue.serverTimestamp(),
  });
}

/** Dados do painel: resumo, listas, assinantes, denúncias e histórico. */
export async function GET(req: NextRequest) {
  try {
    const auth = await exigirAdmin(req);
    if (auth instanceof NextResponse) return auth;

    const db = getAdminDb();
    const agora = Date.now();
    const seteDias = Timestamp.fromMillis(agora - 7 * DIA);

    const [
      fretesSnap,
      usersSnap,
      motoristasSnap,
      premiumSnap,
      assinaturasSnap,
      denunciasSnap,
      logsSnap,
      totalUsers,
      novosUsers,
      fretesAtivos,
      totalMotoristas,
      selosSnap,
      suporteAbertos,
    ] = await Promise.all([
      db.collection(COLLECTIONS.fretes).orderBy("criadoEm", "desc").limit(200).get(),
      db.collection(COLLECTIONS.users).orderBy("criadoEm", "desc").limit(300).get(),
      db.collection(COLLECTIONS.motoristas).limit(300).get(),
      db.collection(COLLECTIONS.users).where("plano", "in", ["premium_mensal", "premium_anual"]).limit(500).get(),
      db.collection(COLLECTIONS.assinaturas).limit(1000).get(),
      db.collection(COLLECTIONS.denuncias).orderBy("criadoEm", "desc").limit(100).get(),
      db.collection(COLLECTIONS.adminLogs).orderBy("em", "desc").limit(60).get(),
      db.collection(COLLECTIONS.users).count().get(),
      db.collection(COLLECTIONS.users).where("criadoEm", ">=", seteDias).count().get(),
      db.collection(COLLECTIONS.fretes).where("status", "==", "ativo").count().get(),
      db.collection(COLLECTIONS.users).where("tipoConta", "==", "motorista").count().get(),
      db.collection(COLLECTIONS.selos).limit(300).get(),
      db.collection(COLLECTIONS.suporte).where("status", "==", "aberto").count().get(),
    ]);

    const selos = selosSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          uid: d.id,
          nome: x.nome ?? "Usuário",
          tipoConta: x.tipoConta ?? "cliente",
          rntrc: x.rntrc ?? null,
          cnpj: x.cnpj ?? null,
          telefone: x.telefone ?? "",
          status: x.status ?? "pendente",
          motivo: x.motivo ?? "",
          pedidoEm: ms(x.pedidoEm),
        };
      })
      .sort((a, b) => Number(b.status === "pendente") - Number(a.status === "pendente") || b.pedidoEm - a.pedidoEm);

    const fretes = fretesSnap.docs.map((d) => {
      const f = d.data();
      return {
        id: d.id,
        clienteNome: f.clienteNome ?? "Cliente",
        descricaoCarga: f.descricaoCarga ?? "",
        cidadeOrigem: f.cidadeOrigem ?? "",
        estadoOrigem: f.estadoOrigem ?? "",
        cidadeDestino: f.cidadeDestino ?? "",
        estadoDestino: f.estadoDestino ?? "",
        valorFrete: f.valorFrete ?? 0,
        status: f.status ?? "ativo",
        criadoEm: ms(f.criadoEm),
      };
    });

    const usuarios = usersSnap.docs.map((d) => {
      const u = d.data();
      return {
        uid: d.id,
        nomeCompleto: u.nomeCompleto ?? "Usuário",
        email: u.email ?? "",
        documento: u.documento ?? "",
        telefone: u.telefone ?? "",
        tipoConta: u.tipoConta ?? "cliente",
        plano: planoEfetivo(u, agora),
        cidade: u.cidade ?? "",
        estado: u.estado ?? "",
        suspenso: u.suspenso === true,
        admin: u.admin === true,
        origem: typeof u.origem === "string" ? u.origem : "",
        criadoEm: ms(u.criadoEm),
      };
    });

    // Motoristas: junta os dados do veículo com o perfil.
    const perfis = await Promise.all(
      motoristasSnap.docs.map((d) => db.collection(COLLECTIONS.users).doc(d.id).get()),
    );
    const motoristas = motoristasSnap.docs
      .map((d, i) => {
        const m = d.data();
        const u = perfis[i].exists ? perfis[i].data()! : null;
        if (!u) return null;
        return {
          uid: d.id,
          nomeCompleto: u.nomeCompleto ?? "Motorista",
          documento: u.documento ?? "",
          telefone: u.telefone ?? "",
          email: u.email ?? "",
          cidade: u.cidade ?? "",
          estado: u.estado ?? "",
          cnhNumero: m.cnhNumero ?? "",
          cnhCategoria: m.cnhCategoria ?? "",
          tipoVeiculo: m.tipoVeiculo ?? "",
          placa: m.placa ?? "",
          capacidadeCargaKg: m.capacidadeCargaKg ?? 0,
          verificado: m.verificado === true,
          recusado: m.recusado === true,
          motivoRecusa: m.motivoRecusa ?? "",
          criadoEm: ms(u.criadoEm ?? m.criadoEm),
        };
      })
      .filter((m): m is NonNullable<typeof m> => m !== null)
      // Pendentes primeiro, depois os mais novos.
      .sort(
        (a, b) =>
          Number(a.verificado || a.recusado) - Number(b.verificado || b.recusado) ||
          b.criadoEm - a.criadoEm,
      );

    // Assinaturas pagas, indexadas pelo usuário (a mais recente vence).
    const assinaturaPorUid = new Map<string, FirebaseFirestore.DocumentData>();
    let receitaMensal = 0;
    let cancelamentos30d = 0;
    for (const d of assinaturasSnap.docs) {
      const a = d.data();
      const anterior = assinaturaPorUid.get(a.uid);
      if (!anterior || ms(a.atualizadoEm) > ms(anterior.atualizadoEm)) {
        assinaturaPorUid.set(a.uid, a);
      }
      if (a.status === "ativa") {
        const valor = Number(a.valor) || 0;
        receitaMensal += a.plano === "premium_anual" ? valor / 12 : valor;
      }
      if ((a.status === "cancelada" || a.status === "pausada") && ms(a.canceladaEm) > agora - 30 * DIA) {
        cancelamentos30d++;
      }
    }

    const assinantes = premiumSnap.docs
      .map((d) => {
        const u = d.data();
        const efetivo = planoEfetivo(u, agora);
        if (!isPremium(efetivo as Plano)) return null;
        const a = assinaturaPorUid.get(d.id);
        return {
          uid: d.id,
          nomeCompleto: u.nomeCompleto ?? "Usuário",
          email: u.email ?? "",
          plano: efetivo,
          // Premium sem assinatura no Mercado Pago foi dado à mão: conta como cortesia.
          cortesia: u.planoCortesia === true || !a,
          cancelado: u.planoCancelado === true,
          expiraEm: ms(u.planoExpiraEm),
          statusMp: a?.status ?? null,
          valor: a ? Number(a.valor) || 0 : 0,
          desde: ms(a?.criadoEm ?? u.atualizadoEm),
        };
      })
      .filter((a): a is NonNullable<typeof a> => a !== null)
      .sort((a, b) => Number(a.cortesia) - Number(b.cortesia) || b.desde - a.desde);

    const denuncias = denunciasSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        tipo: x.tipo ?? "usuario",
        alvoId: x.alvoId ?? "",
        alvoNome: x.alvoNome ?? "",
        motivo: x.motivo ?? "",
        detalhe: x.detalhe ?? "",
        autorUid: x.autorUid ?? "",
        autorNome: x.autorNome ?? "",
        status: x.status ?? "aberta",
        resolucao: x.resolucao ?? "",
        criadoEm: ms(x.criadoEm),
      };
    });

    const historico = logsSnap.docs.map((d) => {
      const l = d.data();
      return {
        id: d.id,
        acao: l.acao ?? "",
        alvoNome: l.alvoNome ?? "",
        detalhe: l.detalhe ?? "",
        adminNome: l.adminNome ?? "",
        em: ms(l.em),
      };
    });

    const resumo = {
      usuarios: totalUsers.data().count,
      motoristas: totalMotoristas.data().count,
      novos7d: novosUsers.data().count,
      motoristasPendentes: motoristas.filter((m) => !m.verificado && !m.recusado).length,
      fretesAtivos: fretesAtivos.data().count,
      premiumPagos: assinantes.filter((a) => !a.cortesia).length,
      cortesias: assinantes.filter((a) => a.cortesia).length,
      receitaMensal: Math.round(receitaMensal * 100) / 100,
      cancelamentos30d,
      denunciasAbertas: denuncias.filter((d) => d.status === "aberta").length,
      selosPendentes: selos.filter((x) => x.status === "pendente").length,
      suporteAbertos: suporteAbertos.data().count,
    };

    return NextResponse.json({
      resumo,
      fretes,
      usuarios,
      motoristas,
      assinantes,
      denuncias,
      historico,
      selos,
    });
  } catch (e) {
    console.error("Erro admin GET:", e);
    return NextResponse.json({ erro: "Falha ao carregar." }, { status: 500 });
  }
}

/** Ações de moderação. Toda ação fica no histórico. */
export async function POST(req: NextRequest) {
  try {
    const auth = await exigirAdmin(req);
    if (auth instanceof NextResponse) return auth;

    const body = (await req.json()) as {
      tipo?: string;
      id?: string;
      dias?: number;
      motivo?: string;
    };
    const { tipo, id } = body;
    if (!tipo || !id) {
      return NextResponse.json({ erro: "Dados incompletos." }, { status: 400 });
    }

    const db = getAdminDb();
    const carimbo = { atualizadoEm: FieldValue.serverTimestamp() };
    const userRef = db.collection(COLLECTIONS.users).doc(id);
    const nomeDe = async (uid: string) =>
      ((await db.collection(COLLECTIONS.users).doc(uid).get()).data()?.nomeCompleto as string) ??
      "Usuário";

    switch (tipo) {
      case "frete_cancelar":
      case "frete_reativar": {
        const ref = db.collection(COLLECTIONS.fretes).doc(id);
        const f = (await ref.get()).data();
        if (!f) return NextResponse.json({ erro: "Frete não encontrado." }, { status: 404 });
        await ref.update({ status: tipo === "frete_cancelar" ? "cancelado" : "ativo", ...carimbo });
        await registrar(auth, tipo, id, `${f.cidadeOrigem}/${f.estadoOrigem} → ${f.cidadeDestino}/${f.estadoDestino}`);
        break;
      }
      case "user_suspender":
        if (id === auth.uid) {
          return NextResponse.json({ erro: "Você não pode suspender a si mesmo." }, { status: 400 });
        }
        await userRef.update({ suspenso: true, ...carimbo });
        await registrar(auth, tipo, id, await nomeDe(id));
        break;
      case "user_reativar":
        await userRef.update({ suspenso: false, ...carimbo });
        await registrar(auth, tipo, id, await nomeDe(id));
        break;
      case "motorista_verificar":
      case "motorista_desverificar":
      case "motorista_recusar": {
        const ref = db.collection(COLLECTIONS.motoristas).doc(id);
        if (!(await ref.get()).exists) {
          return NextResponse.json({ erro: "Motorista não encontrado." }, { status: 404 });
        }
        const motivo = (body.motivo ?? "").trim().slice(0, 300);
        if (tipo === "motorista_recusar" && !motivo) {
          return NextResponse.json({ erro: "Informe o motivo da recusa." }, { status: 400 });
        }
        const verificar = tipo === "motorista_verificar";
        const recusar = tipo === "motorista_recusar";
        await ref.update({
          verificado: verificar,
          verificadoEm: verificar ? FieldValue.serverTimestamp() : null,
          verificadoPor: verificar ? auth.uid : null,
          recusado: recusar,
          motivoRecusa: recusar ? motivo : null,
          ...carimbo,
        });
        // Aviso para o motorista (central de avisos e celular).
        if (verificar || recusar) {
          await avisar([id], {
            titulo: verificar ? "Cadastro verificado" : "Cadastro não aprovado",
            corpo: verificar
              ? "Seu cadastro foi conferido. O selo de verificado já aparece para os clientes."
              : `Motivo: ${motivo}. Corrija os dados no seu perfil.`,
            href: verificar ? "/painel" : "/perfil",
          }).catch(() => {});
        }
        await registrar(auth, tipo, id, await nomeDe(id), motivo);
        break;
      }
      case "premium_cortesia": {
        const dias = Math.round(Number(body.dias));
        if (!Number.isFinite(dias) || dias < 1 || dias > 366) {
          return NextResponse.json({ erro: "Escolha entre 1 e 366 dias." }, { status: 400 });
        }
        const u = (await userRef.get()).data();
        if (!u) return NextResponse.json({ erro: "Usuário não encontrado." }, { status: 404 });
        const pagante =
          isPremium(planoEfetivo(u) as Plano) && u.planoCortesia !== true && u.planoCancelado !== true;
        if (pagante) {
          return NextResponse.json(
            { erro: "Este usuário já tem assinatura paga ativa." },
            { status: 400 },
          );
        }
        // Se já tem cortesia valendo, soma os dias a partir do fim dela.
        const base = Math.max(Date.now(), u.planoCortesia ? ms(u.planoExpiraEm) : 0);
        await userRef.set(
          {
            plano: "premium_mensal",
            planoExpiraEm: Timestamp.fromMillis(base + dias * DIA),
            planoCancelado: true, // acaba exatamente na data, sem tolerância
            planoCortesia: true,
            ...carimbo,
          },
          { merge: true },
        );
        await sincronizarDestaque(id, true);
        await registrar(auth, tipo, id, u.nomeCompleto ?? "Usuário", `${dias} dias`);
        break;
      }
      case "premium_remover_cortesia": {
        const u = (await userRef.get()).data();
        // Premium dado à mão (sem assinatura no Mercado Pago) também pode ser retirado.
        const temAssinatura = !(
          await db.collection(COLLECTIONS.assinaturas).where("uid", "==", id).limit(1).get()
        ).empty;
        if (!u || (!u.planoCortesia && temAssinatura)) {
          return NextResponse.json({ erro: "Este usuário não tem cortesia." }, { status: 400 });
        }
        await userRef.set(
          { plano: "gratuito", planoExpiraEm: null, planoCancelado: false, planoCortesia: false, ...carimbo },
          { merge: true },
        );
        await sincronizarDestaque(id, false);
        await registrar(auth, tipo, id, u.nomeCompleto ?? "Usuário");
        break;
      }
      case "denuncia_procedente":
      case "denuncia_improcedente": {
        const ref = db.collection(COLLECTIONS.denuncias).doc(id);
        const d = (await ref.get()).data();
        if (!d) return NextResponse.json({ erro: "Denúncia não encontrada." }, { status: 404 });
        const resolucao = (body.motivo ?? "").trim().slice(0, 300);
        await ref.update({
          status: tipo === "denuncia_procedente" ? "procedente" : "improcedente",
          resolucao,
          resolvidaPor: auth.uid,
          resolvidaEm: FieldValue.serverTimestamp(),
        });
        await registrar(auth, tipo, id, d.alvoNome ?? "", resolucao);
        break;
      }
      case "selo_aprovar":
      case "selo_recusar":
      case "selo_remover": {
        const ref = db.collection(COLLECTIONS.selos).doc(id);
        const x = (await ref.get()).data();
        if (!x) return NextResponse.json({ erro: "Pedido não encontrado." }, { status: 404 });
        const motivo = (body.motivo ?? "").trim().slice(0, 300);
        if (tipo !== "selo_aprovar" && !motivo) {
          return NextResponse.json({ erro: "Informe o motivo." }, { status: 400 });
        }
        const aprovar = tipo === "selo_aprovar";
        await ref.update({
          status: aprovar ? "aprovado" : "recusado",
          motivo: aprovar ? null : motivo,
          decididoPor: auth.uid,
          decididoEm: FieldValue.serverTimestamp(),
        });
        await avisar([id], {
          titulo: aprovar ? "Selo Profissional aprovado" : "Selo Profissional não aprovado",
          corpo: aprovar ? "O selo já aparece nos seus fretes e para quem anuncia." : `Motivo: ${motivo}`,
          href: "/assinatura",
        }).catch(() => {});
        await registrar(auth, tipo, id, x.nome ?? "Usuário", motivo);
        break;
      }
      case "dados_ver":
        // Só registra que o admin abriu os dados pessoais completos (LGPD).
        await registrar(auth, tipo, id, await nomeDe(id));
        break;
      default:
        return NextResponse.json({ erro: "Ação inválida." }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Erro admin POST:", e);
    return NextResponse.json({ erro: "Falha ao executar a ação." }, { status: 500 });
  }
}
