import type { Plano, TipoConta } from "@/types/common";

/**
 * Modelo de planos do Trajjeto 163.
 *
 * A plataforma é gratuita para todos (publicar, buscar, chat, alertas,
 * acompanhamento e calculadoras). Quem paga o Pro ganha visibilidade e
 * velocidade. Os ids "premium_mensal" e "premium_anual" continuam os mesmos
 * por compatibilidade; o nome e o preço mudam conforme o tipo de conta.
 */
export interface RegrasPlano {
  id: Plano;
  ciclo: "mensal" | "anual" | "nenhum";
  publicacoesPorMes: number; // Infinity = ilimitado
  rotasAlerta: number; // rotas de alerta que o motorista pode salvar
  alertaAntecipado: boolean; // recebe o alerta de frete novo antes dos outros
  destaqueAnuncios: boolean; // fretes publicados saem em destaque
  seloProfissional: boolean; // pode pedir o Selo Profissional
  relatorio: boolean; // relatório e planilha para o contador
  prioridadeInteressados: boolean; // aparece primeiro para quem anunciou
}

const PRO = {
  publicacoesPorMes: Infinity,
  rotasAlerta: 6,
  alertaAntecipado: true,
  destaqueAnuncios: true,
  seloProfissional: true,
  relatorio: true,
  prioridadeInteressados: true,
} as const;

export const PLANOS: Record<Plano, RegrasPlano> = {
  gratuito: {
    id: "gratuito",
    ciclo: "nenhum",
    // Na prática ilimitado; o teto só segura robô e spam.
    publicacoesPorMes: 200,
    rotasAlerta: 2,
    alertaAntecipado: false,
    destaqueAnuncios: false,
    seloProfissional: false,
    relatorio: false,
    prioridadeInteressados: false,
  },
  premium_mensal: { id: "premium_mensal", ciclo: "mensal", ...PRO },
  premium_anual: { id: "premium_anual", ciclo: "anual", ...PRO },
};

/** Preço cobrado por ciclo, em reais. Anual = 10 meses (2 de graça). */
export const PRECOS: Record<TipoConta, { mensal: number; anual: number }> = {
  motorista: { mensal: 19.9, anual: 199 },
  cliente: { mensal: 79, anual: 790 },
};

/** Minutos que o motorista Pro recebe o alerta antes dos outros. */
export const MINUTOS_ALERTA_ANTECIPADO = 15;

/** Valor do impulso avulso de um frete e quantos dias ele dura. */
export const IMPULSO = { preco: 9.9, dias: 3 } as const;

/** True se o plano for qualquer variante paga (Pro). */
export function isPremium(plano: Plano | string | null | undefined): boolean {
  return plano === "premium_mensal" || plano === "premium_anual";
}

/**
 * Resolve as regras de um plano. "Fail closed": qualquer valor desconhecido
 * cai para o plano gratuito (menor privilégio).
 */
export function regrasDoPlano(plano: string | null | undefined): RegrasPlano {
  if (plano && plano in PLANOS) return PLANOS[plano as Plano];
  return PLANOS.gratuito;
}

/** Nome do Pro para cada lado do site. */
export function nomePro(tipo: TipoConta | string | null | undefined): string {
  return tipo === "motorista" ? "Motorista Pro" : "Empresa Pro";
}

/** Nome do plano como aparece para a pessoa. */
export function rotuloDoPlano(plano: Plano | string | null | undefined, tipo: TipoConta | string | null | undefined) {
  if (!isPremium(plano)) return "Gratuito";
  return `${nomePro(tipo)} ${plano === "premium_anual" ? "Anual" : "Mensal"}`;
}

/** Preço do plano pago para o tipo de conta. */
export function precoDoPlano(plano: Plano | string | null | undefined, tipo: TipoConta | string | null | undefined) {
  const p = PRECOS[tipo === "motorista" ? "motorista" : "cliente"];
  if (plano === "premium_anual") return p.anual;
  if (plano === "premium_mensal") return p.mensal;
  return 0;
}

/** Benefícios do Pro, por lado. Só entra aqui o que o site já faz. */
export const BENEFICIOS_PRO: Record<TipoConta, string[]> = {
  motorista: [
    `Alerta de frete novo na sua rota pelo menos ${MINUTOS_ALERTA_ANTECIPADO} minutos antes dos outros motoristas`,
    "Até 6 rotas de alerta (no gratuito são 2)",
    "Caminhão disponível no topo da lista, até 3 anúncios e 7 dias no ar",
    "Aparece primeiro na lista de interessados do frete",
    "Selo Profissional, depois da conferência do RNTRC",
    "Relatório e planilha dos fretes para o contador",
  ],
  cliente: [
    "Todos os seus fretes em destaque, no topo da busca",
    "Selo Profissional da empresa, depois da conferência do CNPJ",
    "Relatório e planilha dos fretes para o contador",
  ],
};

/** O que é grátis para todos. */
export const BENEFICIOS_GRATIS = [
  "Publicar fretes sem limite",
  "Buscar fretes e falar pelo WhatsApp ou pelo chat",
  "Alerta de frete na rota no celular",
  "Anunciar caminhão vazio para as empresas",
  "Acompanhamento da entrega com mapa",
  "Custo da viagem, quanto sobra e piso ANTT",
  "Frete líquido com CBS e IBS",
];

export const MENSAGEM_LIMITE_PUBLICACOES =
  "Sua conta chegou a 200 fretes publicados neste mês, o limite de segurança contra spam. Se você publica mais que isso, fale com a gente pelo WhatsApp que liberamos.";
