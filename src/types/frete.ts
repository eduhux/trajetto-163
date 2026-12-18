import type {
  BaseDocument,
  EstadoUF,
  FirestoreDate,
  StatusFrete,
  Urgencia,
} from "./common";

/** Documento `fretes/{id}`. Anuncio de frete publicado por um cliente. */
export interface FreteDoc extends BaseDocument {
  // Autor
  clienteUid: string;
  clienteNome: string;
  clienteFotoUrl: string | null;

  // Rota
  estadoOrigem: EstadoUF;
  estadoDestino: EstadoUF;
  cidadeOrigem: string;
  cidadeDestino: string;

  // Carga
  descricaoCarga: string;
  pesoKg: number;
  volumeM3: number | null;
  valorFrete: number;
  // Quando true, o valor sera combinado no chat (valorFrete fica 0).
  valorACombinar?: boolean;
  dataColeta: FirestoreDate;
  observacoes: string | null;
  urgencia: Urgencia;
  // Tipos de caminhão que servem (até 2). Vazio ou ausente = qualquer um.
  veiculos?: string[];

  // Estado
  status: StatusFrete;

  // Destaque (premium): aparece primeiro nas buscas
  destaque: boolean;
  // Impulso avulso pago: fica em destaque até esta data (ms).
  destaqueAte?: number | null;

  // Metricas denormalizadas
  visualizacoes: number;
  contatosRecebidos: number;
  // Motoristas que receberam o alerta da rota quando o frete saiu.
  alertados?: number;

  // Vinculo apos finalizacao (para avaliacao)
  motoristaUid: string | null;
  // Marca que o motorista ja avaliou o cliente deste frete (avaliacao mutua).
  clienteAvaliado?: boolean;
  // Empresa finalizou em nome do motorista. "pendente": falta ele confirmar.
  finalizadoPelaEmpresa?: boolean;
  confirmacaoMotorista?: "pendente" | "confirmada" | "recusada" | "dispensada";
}

/**
 * Documento `conversas/{id}`. Thread entre um cliente e um motorista,
 * geralmente ancorada em um frete.
 */
export interface ConversaDoc extends BaseDocument {
  freteId: string | null;
  participantes: [string, string]; // [uidA, uidB] ordenados
  // Resumo denormalizado para a lista de conversas
  ultimaMensagem: string;
  ultimaMensagemEm: FirestoreDate;
  // Contador de nao lidas por participante: { [uid]: number }
  naoLidas: Record<string, number>;
  // Metadados de exibicao por participante: { [uid]: { nome, fotoUrl } }
  metaParticipantes: Record<string, { nome: string; fotoUrl: string | null }>;
}

/** Documento `conversas/{id}/mensagens/{id}`. */
export interface MensagemDoc extends BaseDocument {
  conversaId: string;
  autorUid: string;
  texto: string;
  lida: boolean;
  // Anexo opcional (foto/documento enviado pelo Storage)
  anexoUrl?: string | null;
  anexoNome?: string | null;
  anexoTipo?: string | null; // mime type
  anexoEhImagem?: boolean;
}

/** Documento `avaliacoes/{id}`. Avaliacao de um motorista apos um frete. */
export interface AvaliacaoDoc extends BaseDocument {
  freteId: string;
  motoristaUid: string;
  clienteUid: string;
  clienteNome: string;
  nota: 1 | 2 | 3 | 4 | 5;
  comentario: string | null;
}

/** Documento `notificacoes/{id}`. */
export interface NotificacaoDoc extends BaseDocument {
  destinatarioUid: string;
  tipo: "mensagem" | "contato" | "avaliacao" | "sistema" | "assinatura";
  titulo: string;
  corpo: string;
  lida: boolean;
  // Link interno opcional para abrir ao clicar
  href: string | null;
}

/** Documento `banners/{id}`. Banners gerenciaveis pelo admin. */
export interface BannerDoc extends BaseDocument {
  titulo: string;
  imagemUrl: string;
  href: string | null;
  ativo: boolean;
  ordem: number;
}

/** Documento `configuracoes/{chave}`. Config global do sistema. */
export interface ConfiguracaoDoc {
  chave: string;
  valor: unknown;
  atualizadoEm: FirestoreDate;
}

/** Avaliacao do CLIENTE feita por um motorista (avaliacao mutua). */
export interface AvaliacaoClienteDoc extends BaseDocument {
  freteId: string;
  clienteUid: string; // avaliado
  avaliadorUid: string; // motorista que avaliou
  avaliadorNome: string;
  nota: 1 | 2 | 3 | 4 | 5;
  comentario: string | null;
}
