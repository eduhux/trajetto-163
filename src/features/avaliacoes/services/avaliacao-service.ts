"use client";

import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { COLLECTIONS } from "@/lib/firebase/collections";
import type { AvaliacaoDoc } from "@/types";

export interface CandidatoMotorista {
  uid: string;
  nome: string;
  ehMotorista: boolean;
  avaliacaoMedia: number;
  totalAvaliacoes: number;
  verificado: boolean;
}

/** Lista os usuarios que conversaram sobre o frete (via servidor protegido). */
export async function buscarCandidatosMotorista(
  freteId: string,
): Promise<CandidatoMotorista[]> {
  const user = auth.currentUser;
  if (!user) throw new Error("Você precisa estar logado.");

  const idToken = await user.getIdToken();
  const res = await fetch(`/api/candidatos?freteId=${encodeURIComponent(freteId)}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error("Não foi possível carregar os candidatos.");
  const data = (await res.json()) as { candidatos?: CandidatoMotorista[] };
  return data.candidatos ?? [];
}

/** Conclui o frete e registra a avaliacao do motorista (via servidor). */
export async function concluirComAvaliacao(params: {
  freteId: string;
  motoristaUid: string;
  nota: number;
  comentario: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("Você precisa estar logado.");

  const idToken = await user.getIdToken();
  const res = await fetch("/api/avaliacao", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as { ok?: boolean; erro?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.erro ?? "Não foi possível concluir a avaliação.");
  }
}

/** Marca o frete como finalizado sem avaliar (quando ninguem foi escolhido). */
export async function marcarConcluido(freteId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.fretes, freteId), {
    status: "finalizado",
    atualizadoEm: serverTimestamp(),
  });
}

/** Carreteiro avalia o cliente de um frete que realizou (via servidor). */
export async function avaliarCliente(params: {
  freteId: string;
  nota: number;
  comentario: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("Você precisa estar logado.");

  const idToken = await user.getIdToken();
  const res = await fetch("/api/avaliacao-cliente", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as { ok?: boolean; erro?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.erro ?? "Não foi possível enviar a avaliação.");
  }
}

/** Busca a avaliacao de um frete (se existir). */
export async function buscarAvaliacao(
  freteId: string,
): Promise<AvaliacaoDoc | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.avaliacoes, freteId));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as AvaliacaoDoc) : null;
}

async function tokenAtual() {
  const user = auth.currentUser;
  if (!user) throw new Error("Você precisa estar logado.");
  return user.getIdToken();
}

/** Busca motoristas cadastrados pelo nome, telefone ou placa (só para empresas). */
export async function buscarMotoristas(q: string) {
  const res = await fetch(`/api/motoristas/buscar?q=${encodeURIComponent(q)}`, {
    headers: { Authorization: `Bearer ${await tokenAtual()}` },
  });
  const d = (await res.json().catch(() => ({}))) as {
    motoristas?: import("@/app/api/motoristas/buscar/route").MotoristaEncontrado[];
    erro?: string;
  };
  if (!res.ok) throw new Error(d.erro ?? "Não foi possível buscar.");
  return d.motoristas ?? [];
}

/** Empresa finaliza o frete em nome de um motorista cadastrado (nota opcional). */
export async function finalizarFrete(params: { freteId: string; motoristaUid: string; nota: number | null; comentario: string }) {
  const res = await fetch("/api/fretes/finalizar", {
    method: "POST",
    headers: { Authorization: `Bearer ${await tokenAtual()}`, "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const d = (await res.json().catch(() => ({}))) as { ok?: boolean; erro?: string; pendenteConfirmacao?: boolean };
  if (!res.ok || !d.ok) throw new Error(d.erro ?? "Não foi possível finalizar o frete.");
  return { pendenteConfirmacao: !!d.pendenteConfirmacao };
}

/** Motorista confirma ou recusa um frete que a empresa finalizou em nome dele. */
export async function responderFreteFinalizado(freteId: string, aceitar: boolean) {
  const res = await fetch("/api/fretes/confirmar-realizado", {
    method: "POST",
    headers: { Authorization: `Bearer ${await tokenAtual()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ freteId, aceitar }),
  });
  const d = (await res.json().catch(() => ({}))) as { erro?: string };
  if (!res.ok) throw new Error(d.erro ?? "Não foi possível salvar.");
}
