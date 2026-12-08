import type { RegimeTributario } from "@/config/tributos";

const chave = (uid: string) => `trajetto_regime_${uid}`;

/** Regime escolhido na calculadora, guardado neste aparelho. */
export function lerRegimeSalvo(uid: string | undefined): RegimeTributario {
  if (!uid || typeof window === "undefined") return "regular";
  try {
    const v = localStorage.getItem(chave(uid));
    return v === "simples" || v === "autonomo" ? v : "regular";
  } catch {
    return "regular";
  }
}

export function salvarRegime(uid: string | undefined, regime: RegimeTributario) {
  if (!uid) return;
  try {
    localStorage.setItem(chave(uid), regime);
  } catch {
    // Navegador sem armazenamento: só não lembra a escolha.
  }
}

/** Converte "5.000,50", "5000.50" ou "R$ 5.000" em número. */
export function lerValorDigitado(texto: string): number {
  const limpo = texto.replace(/[^\d,.]/g, "");
  if (!limpo) return NaN;
  const normalizado = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(\.\d{3})+$/.test(limpo)
      ? limpo.replace(/\./g, "")
      : limpo;
  return Number(normalizado);
}
