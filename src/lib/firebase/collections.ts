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
  alertasPendentes: "alertas_pendentes", // fila de avisos para quem não é Pro (só servidor)
  interessados: "interessados", // motoristas que chamaram sobre um frete (só servidor)
  disponiveis: "caminhoes_disponiveis", // anúncios de caminhão vazio (só servidor)
  suporte: "suporte", // conversas de suporte com a equipe (só servidor)
  selos: "selos", // pedidos e aprovações do Selo Profissional (só servidor)
  pagamentos: "pagamentos", // pagamentos avulsos, como o impulso de frete (só servidor)
  avisosRodovias: "avisos_rodovias", // alertas do DNIT para o portal de rodovias (só servidor)
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
