"use client";

import { auth } from "@/lib/firebase/client";

export interface AdminFrete {
  id: string;
  clienteNome: string;
  descricaoCarga: string;
  cidadeOrigem: string;
  estadoOrigem: string;
  cidadeDestino: string;
  estadoDestino: string;
  valorFrete: number;
  status: "ativo" | "finalizado" | "cancelado";
  criadoEm: number;
}

export interface AdminUsuario {
  uid: string;
  nomeCompleto: string;
  email: string;
  documento: string;
  telefone: string;
  tipoConta: "cliente" | "motorista";
  plano: string;
  cidade: string;
  estado: string;
  suspenso: boolean;
  admin: boolean;
  origem: string;
  criadoEm: number;
}

export interface AdminMotorista {
  uid: string;
  nomeCompleto: string;
  documento: string;
  telefone: string;
  email: string;
  cidade: string;
  estado: string;
  cnhNumero: string;
  cnhCategoria: string;
  tipoVeiculo: string;
  placa: string;
  capacidadeCargaKg: number;
  verificado: boolean;
  recusado: boolean;
  motivoRecusa: string;
  criadoEm: number;
}

export interface AdminResumo {
  usuarios: number;
  motoristas: number;
  novos7d: number;
  motoristasPendentes: number;
  fretesAtivos: number;
  premiumPagos: number;
  cortesias: number;
  receitaMensal: number;
  cancelamentos30d: number;
  denunciasAbertas: number;
  selosPendentes: number;
  suporteAbertos: number;
}

export interface AdminAssinante {
  uid: string;
  nomeCompleto: string;
  email: string;
  plano: string;
  cortesia: boolean;
  cancelado: boolean;
  expiraEm: number;
  statusMp: string | null;
  valor: number;
  desde: number;
}

export interface AdminDenuncia {
  id: string;
  tipo: "frete" | "usuario";
  alvoId: string;
  alvoNome: string;
  motivo: string;
  detalhe: string;
  autorUid: string;
  autorNome: string;
  status: "aberta" | "procedente" | "improcedente";
  resolucao: string;
  criadoEm: number;
}

export interface AdminSelo {
  uid: string;
  nome: string;
  tipoConta: "motorista" | "cliente";
  rntrc: string | null;
  cnpj: string | null;
  telefone: string;
  status: "pendente" | "aprovado" | "recusado";
  motivo: string;
  pedidoEm: number;
}

export interface AdminLog {
  id: string;
  acao: string;
  alvoNome: string;
  detalhe: string;
  adminNome: string;
  em: number;
}

export interface DadosAdmin {
  resumo: AdminResumo;
  fretes: AdminFrete[];
  usuarios: AdminUsuario[];
  motoristas: AdminMotorista[];
  assinantes: AdminAssinante[];
  denuncias: AdminDenuncia[];
  historico: AdminLog[];
  selos: AdminSelo[];
}

export type AcaoAdmin =
  | "motorista_verificar"
  | "motorista_desverificar"
  | "frete_cancelar"
  | "frete_reativar"
  | "user_suspender"
  | "user_reativar"
  | "motorista_recusar"
  | "premium_cortesia"
  | "premium_remover_cortesia"
  | "denuncia_procedente"
  | "denuncia_improcedente"
  | "dados_ver"
  | "selo_aprovar"
  | "selo_recusar"
  | "selo_remover";

async function token(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Você precisa estar logado.");
  return user.getIdToken();
}

export async function buscarDadosAdmin(): Promise<DadosAdmin> {
  const res = await fetch("/api/admin", {
    headers: { Authorization: `Bearer ${await token()}` },
  });
  if (!res.ok) throw new Error("Acesso restrito ou falha ao carregar.");
  return res.json();
}

export async function acaoAdmin(
  tipo: AcaoAdmin,
  id: string,
  extra: { dias?: number; motivo?: string } = {},
): Promise<void> {
  const res = await fetch("/api/admin", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await token()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ tipo, id, ...extra }),
  });
  const data = (await res.json()) as { ok?: boolean; erro?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.erro ?? "Não foi possível executar a ação.");
  }
}
