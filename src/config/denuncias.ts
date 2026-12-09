/** Motivos que o usuário escolhe ao denunciar um frete ou uma pessoa. */
export const MOTIVOS_DENUNCIA = [
  "Golpe ou pedido de pagamento antecipado",
  "Frete falso ou que não existe",
  "Dados ou documentos falsos",
  "Ofensa, ameaça ou assédio",
  "Calote ou não pagou o combinado",
  "Outro motivo",
] as const;

export type MotivoDenuncia = (typeof MOTIVOS_DENUNCIA)[number];
