/** Nomes canonicos das collections do Firestore. Fonte unica da verdade. */
export const COLLECTIONS = {
  users: "users",
  motoristas: "motoristas",
  fretes: "fretes",
  assinaturas: "assinaturas",
  conversas: "conversas",
  mensagens: "mensagens", // subcollection de conversas/{id}/mensagens
  avaliacoes: "avaliacoes",
  avaliacoesCliente: "avaliacoes_cliente",
  notificacoes: "notificacoes",
  banners: "banners",
  configuracoes: "configuracoes",
  denuncias: "denuncias",
  adminLogs: "admin_logs",
  entregas: "entregas", // acompanhamento da entrega (só servidor)
  rotasMotorista: "rotas_motorista", // alertas de frete na rota
  inscricoesPush: "inscricoes_push", // aparelhos que recebem aviso (só servidor)
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
