/**
 * Tipos base compartilhados em todo o dominio Trajetto.
 */
import type { Timestamp } from "firebase/firestore";

/** Estados atendidos pelo Trajjeto: o Brasil inteiro. */
export type EstadoUF =
  | "AC"
  | "AL"
  | "AM"
  | "AP"
  | "BA"
  | "CE"
  | "DF"
  | "ES"
  | "GO"
  | "MA"
  | "MG"
  | "MS"
  | "MT"
  | "PA"
  | "PB"
  | "PE"
  | "PI"
  | "PR"
  | "RJ"
  | "RN"
  | "RO"
  | "RR"
  | "RS"
  | "SC"
  | "SE"
  | "SP"
  | "TO";

/** Lista em ordem de exibição (seletores e filtros), por sigla. */
export const ESTADOS: EstadoUF[] = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

/** Nome por extenso de cada estado. */
export const NOMES_ESTADOS: Record<EstadoUF, string> = {"AC": "Acre", "AL": "Alagoas", "AM": "Amazonas", "AP": "Amapá", "BA": "Bahia", "CE": "Ceará", "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás", "MA": "Maranhão", "MG": "Minas Gerais", "MS": "Mato Grosso do Sul", "MT": "Mato Grosso", "PA": "Pará", "PB": "Paraíba", "PE": "Pernambuco", "PI": "Piauí", "PR": "Paraná", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte", "RO": "Rondônia", "RR": "Roraima", "RS": "Rio Grande do Sul", "SC": "Santa Catarina", "SE": "Sergipe", "SP": "São Paulo", "TO": "Tocantins"};

/** Papel do usuario no sistema. */
export type TipoConta = "cliente" | "motorista";

/** Plano de assinatura. "gratuito" e o default. */
export type Plano = "gratuito" | "premium_mensal" | "premium_anual";

/** Status de um frete publicado. */
export type StatusFrete = "ativo" | "finalizado" | "cancelado";

/** Status de uma assinatura no Mercado Pago. */
export type StatusAssinatura =
  | "pendente"
  | "ativa"
  | "pausada"
  | "cancelada"
  | "expirada";

/** Nivel de urgencia de um frete. */
export type Urgencia = "normal" | "urgente" | "imediato";

/** Categoria da CNH. */
export type CategoriaCNH = "A" | "B" | "C" | "D" | "E" | "AB" | "AC" | "AD" | "AE";

/** Tipo de veiculo do motorista. */
export type TipoVeiculo =
  | "moto"
  | "carro"
  | "utilitario"
  | "van"
  | "caminhao_3_4"
  | "caminhao_toco"
  | "caminhao_truck"
  | "carreta";

/**
 * Tipo flexivel de timestamp. O Firestore retorna `Timestamp` no cliente,
 * mas em DTOs serializados (API, props de server component) trabalhamos com
 * numero de milissegundos. Servicos devem normalizar para `number`.
 */
export type FirestoreDate = Timestamp | number;

/** Campos de auditoria presentes em todos os documentos. */
export interface BaseDocument {
  id: string;
  criadoEm: FirestoreDate;
  atualizadoEm: FirestoreDate;
}
