/** "Caminhão disponível": o motorista avisa que está com o caminhão vazio. */
export const CARROCERIAS = [
  "Baú",
  "Sider",
  "Graneleira",
  "Grade baixa",
  "Frigorífica",
  "Tanque",
  "Caçamba",
  "Prancha",
  "Porta-contêiner",
  "Cegonha",
  "Outra",
] as const;

export const ROTULO_VEICULO: Record<string, string> = {
  carreta: "Carreta",
  caminhao_truck: "Truck",
  caminhao_toco: "Toco",
  caminhao_3_4: "3/4",
  van: "Van",
  utilitario: "Utilitário",
  carro: "Carro",
  moto: "Moto",
};

/** Quantos dias o anúncio fica no ar e quantos ao mesmo tempo, por plano. */
export const REGRAS_DISPONIVEL = {
  gratuito: { dias: 3, ativos: 1 },
  pro: { dias: 7, ativos: 3 },
} as const;

/** Até quantos estados de destino o motorista marca. */
export const MAX_DESTINOS = 6;
