/** Máscaras, validações e atalhos usados na moderação. */

export const soDigitos = (v: string) => v.replace(/\D/g, "");

function cpfValido(cpf: string): boolean {
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  const dig = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(cpf[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dig(9) === Number(cpf[9]) && dig(10) === Number(cpf[10]);
}

function cnpjValido(c: string): boolean {
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = pesos.reduce((acc, p, i) => acc + Number(c[i]) * p, 0);
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
}

/** Confere o documento pelos dígitos verificadores. */
export function documentoValido(doc: string): boolean {
  const d = soDigitos(doc);
  return d.length === 14 ? cnpjValido(d) : cpfValido(d);
}

/** Placa antiga (ABC1234) ou Mercosul (ABC1D23). */
export function placaValida(placa: string): boolean {
  return /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(placa.toUpperCase().replace(/[^A-Z0-9]/g, ""));
}

export const cnhValida = (cnh: string) => soDigitos(cnh).length === 11;

export const telefoneValido = (tel: string) => {
  const d = soDigitos(tel).replace(/^55(?=\d{10,11}$)/, "");
  return d.length === 10 || d.length === 11;
};

/** CPF/CNPJ com o meio escondido: 058.***.***-57 */
export function mascararDocumento(doc: string): string {
  const d = soDigitos(doc);
  if (d.length === 11) return `${d.slice(0, 3)}.***.***-${d.slice(9)}`;
  if (d.length === 14) return `${d.slice(0, 2)}.***.***/****-${d.slice(12)}`;
  return d ? "***" : "";
}

export function formatarDocumento(doc: string): string {
  const d = soDigitos(doc);
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return doc;
}

/** (49) ****-8845 */
export function mascararTelefone(tel: string): string {
  const d = soDigitos(tel).replace(/^55(?=\d{10,11}$)/, "");
  if (d.length < 10) return d ? "***" : "";
  return `(${d.slice(0, 2)}) ****-${d.slice(-4)}`;
}

export function formatarTelefone(tel: string): string {
  const d = soDigitos(tel).replace(/^55(?=\d{10,11}$)/, "");
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return tel;
}

export const mascararCnh = (cnh: string) => {
  const d = soDigitos(cnh);
  return d ? `*******${d.slice(-4)}` : "";
};

/** tr*******@hotmail.com */
export function mascararEmail(email: string): string {
  const [u, dom] = email.split("@");
  if (!dom) return email;
  return `${u.slice(0, 2)}${"*".repeat(Math.max(3, u.length - 2))}@${dom}`;
}

/** Link do WhatsApp com a mensagem pronta pedindo os documentos. */
export function linkWhatsappVerificacao(nome: string, telefone: string, placa: string): string | null {
  let d = soDigitos(telefone);
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12) return null;
  const primeiro = nome.trim().split(/\s+/)[0] ?? "";
  const texto =
    `Olá, ${primeiro}! Aqui é do Trajjeto 163. Para liberar o selo de motorista verificado, ` +
    `pode me mandar uma foto da sua CNH e do documento do veículo (CRLV)` +
    (placa ? ` da placa ${placa.toUpperCase()}` : "") +
    `? Obrigado.`;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}

/** Busca sem acento e sem maiúscula, em vários campos ao mesmo tempo. */
export function normalizar(v: string): string {
  return v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function combina(busca: string, ...campos: string[]): boolean {
  const b = normalizar(busca.trim());
  if (!b) return true;
  const digitos = soDigitos(busca);
  return campos.some(
    (c) => normalizar(c).includes(b) || (digitos.length >= 3 && soDigitos(c).includes(digitos)),
  );
}
