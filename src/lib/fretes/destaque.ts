/** Frete em destaque agora: do plano Pro de quem anunciou ou de um impulso pago ainda valendo. */
export function emDestaque(f: { destaque?: boolean; destaqueAte?: number | null }, agora = Date.now()) {
  return !!f.destaque || (typeof f.destaqueAte === "number" && f.destaqueAte > agora);
}
