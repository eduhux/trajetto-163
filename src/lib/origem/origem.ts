"use client";

/**
 * De onde a pessoa chegou (Instagram, TikTok...). O link da bio leva
 * ?origem=instagram; guardamos a primeira origem por 30 dias e ela vai junto
 * no cadastro, para medir quais vídeos trazem gente.
 */
const CHAVE = "trajjeto:origem";
const VALIDADE = 30 * 86400000;

function limpar(v: string | null): string | null {
  if (!v) return null;
  const s = v.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30);
  return s || null;
}

export function registrarOrigem() {
  try {
    const q = new URLSearchParams(window.location.search);
    const nova = limpar(q.get("origem") ?? q.get("utm_source"));
    if (!nova) return;
    const atual = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { o: string; em: number } | null;
    if (atual && Date.now() - atual.em < VALIDADE) return; // vale a primeira
    localStorage.setItem(CHAVE, JSON.stringify({ o: nova, em: Date.now() }));
  } catch {
    // sem armazenamento: cadastro fica como "direto"
  }
}

export function lerOrigem(): string {
  try {
    const atual = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { o: string; em: number } | null;
    if (atual && Date.now() - atual.em < VALIDADE) return atual.o;
  } catch {
    // ignora
  }
  return "direto";
}
