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

/** Tipos de caminhão que o motorista escolhe no anúncio. */
export const VEICULOS_DISPONIVEL = [
  { id: "vuc", rotulo: "VUC" },
  { id: "caminhao_3_4", rotulo: "3/4" },
  { id: "caminhao_toco", rotulo: "Toco" },
  { id: "caminhao_truck", rotulo: "Truck" },
  { id: "bitruck", rotulo: "Bitruck" },
  { id: "carreta", rotulo: "Carreta" },
  { id: "carreta_ls", rotulo: "Carreta LS" },
  { id: "vanderleia", rotulo: "Vanderleia" },
  { id: "bitrem", rotulo: "Bitrem" },
  { id: "rodotrem", rotulo: "Rodotrem" },
  { id: "van", rotulo: "Van" },
  { id: "utilitario", rotulo: "Utilitário" },
] as const;

export const ROTULO_VEICULO: Record<string, string> = {
  ...Object.fromEntries(VEICULOS_DISPONIVEL.map((v) => [v.id, v.rotulo])),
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
