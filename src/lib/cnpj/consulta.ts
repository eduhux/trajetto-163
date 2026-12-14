/**
 * Dados públicos do CNPJ (cadastro da Receita Federal), pela BrasilAPI,
 * que é gratuita e não pede cadastro.
 */
export interface DadosCnpj {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  ativa: boolean;
  uf: string;
  municipio: string;
}

/** Confere os dois dígitos verificadores do CNPJ. */
export function cnpjValido(v: string): boolean {
  const c = v.replace(/\D/g, "");
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const dv = (base: string) => {
    let soma = 0;
    let peso = base.length - 7;
    for (const n of base) {
      soma += Number(n) * peso--;
      if (peso < 2) peso = 9;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(c.slice(0, 12));
  const d2 = dv(c.slice(0, 12) + d1);
  return c.endsWith(`${d1}${d2}`);
}

const titulo = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, e: string, l: string) => e + l.toUpperCase())
    .replace(/\b(De|Da|Do|Das|Dos|E)\b/g, (m) => m.toLowerCase());

/** null = serviço fora do ar; "nao_encontrado" = CNPJ não existe na base. */
export async function consultarCnpj(cnpj: string): Promise<DadosCnpj | "nao_encontrado" | null> {
  const c = cnpj.replace(/\D/g, "");
  if (!cnpjValido(c)) return "nao_encontrado";
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${c}`, {
      signal: AbortSignal.timeout(10000),
      headers: { "User-Agent": "Trajjeto163/1.0" },
      next: { revalidate: 86400 },
    });
    if (res.status === 404 || res.status === 400) return "nao_encontrado";
    if (!res.ok) return null;
    const d = (await res.json()) as Record<string, unknown>;
    const situacao = String(d.descricao_situacao_cadastral ?? "").toUpperCase();
    return {
      cnpj: c,
      razaoSocial: String(d.razao_social ?? ""),
      nomeFantasia: String(d.nome_fantasia ?? ""),
      situacao: titulo(situacao || "desconhecida"),
      ativa: situacao === "ATIVA",
      uf: String(d.uf ?? ""),
      municipio: titulo(String(d.municipio ?? "")),
    };
  } catch {
    return null;
  }
}
