/** Etapas da entrega que o motorista marca no chat. */
export const ETAPAS = [
  { id: "carregado", rotulo: "Carregado", acao: "Marcar carregado" },
  { id: "em_viagem", rotulo: "Em viagem", acao: "Saí para viagem" },
  { id: "entregue", rotulo: "Entregue", acao: "Marcar entregue" },
] as const;

export type EtapaEntrega = (typeof ETAPAS)[number]["id"];

export interface EntregaPublica {
  freteId: string;
  rota: string;
  carga: string;
  motoristaNome: string;
  placa: string;
  etapas: Partial<Record<EtapaEntrega, number>>;
  atualizadoEm: number;
}
