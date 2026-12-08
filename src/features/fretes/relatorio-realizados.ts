"use client";

import { Timestamp } from "firebase/firestore";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import type { FreteDoc } from "@/types";
import { AVISO_ESTIMATIVA, NBS_FRETE_RODOVIARIO, REGIMES, type RegimeTributario } from "@/config/tributos";
import { ANO_INICIO_REFORMA, formatarPercentual, impostoDoFrete } from "@/lib/tributos/calculo";

function esc(s: string): string {
  return (s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function paraMs(v: FreteDoc["dataColeta"]): number {
  return v instanceof Timestamp ? v.toMillis() : typeof v === "number" ? v : 0;
}

function dataTexto(v: FreteDoc["dataColeta"]): string {
  const ms = paraMs(v);
  return ms ? formatDateBR(ms) : "—";
}

export interface OpcoesRelatorio {
  papel?: "motorista" | "cliente";
  /** Nome da contraparte por frete (usado no lado do cliente: freteId -> nome do motorista). */
  nomesPorFrete?: Record<string, string>;
  /** Texto do período aplicado, para constar no cabeçalho (ex.: "01/08/2026 a 31/08/2026"). */
  periodoTexto?: string;
  /** Premium: inclui CBS e IBS estimados de cada frete, pelo regime de quem emitiu a nota. */
  tributos?: { regime: RegimeTributario };
}

/** Ano do frete: data da coleta, ou o ano atual se não houver data. */
function anoDoFrete(f: FreteDoc): number {
  const ms = paraMs(f.dataColeta);
  return new Date(ms || Date.now()).getFullYear();
}

/** Imposto estimado de cada frete do relatório. */
function tributosDosFretes(fretes: FreteDoc[], regime: RegimeTributario) {
  return fretes.map((f) =>
    impostoDoFrete(f.valorACombinar ? 0 : f.valorFrete || 0, anoDoFrete(f), regime),
  );
}

const rotuloRegime = (r: RegimeTributario) => REGIMES.find((x) => x.id === r)?.rotulo ?? r;

/**
 * Abre um relatório limpo em nova aba e chama a impressão do navegador,
 * onde o usuário pode "Salvar como PDF". Sem dependência externa.
 */
export function baixarRelatorioRealizados(
  fretes: FreteDoc[],
  nomePessoa: string,
  opcoes: OpcoesRelatorio = {},
) {
  const { papel = "motorista", nomesPorFrete, periodoTexto } = opcoes;
  const ehMotorista = papel === "motorista";

  // Coluna da contraparte: motorista -> Cliente (sempre); cliente -> Motorista (se houver nomes).
  const temContraparte = ehMotorista || !!nomesPorFrete;
  const contraparteHead = ehMotorista ? "Cliente" : "Motorista";
  const nomeContraparte = (f: FreteDoc) =>
    ehMotorista ? f.clienteNome : (nomesPorFrete?.[f.id] ?? "—");

  const total = fretes.reduce((s, f) => s + (f.valorACombinar ? 0 : f.valorFrete || 0), 0);
  const geradoEm = formatDateBR(Date.now());
  const titulo = opcoes.tributos
    ? "Relatório para o contador: fretes com CBS e IBS estimados"
    : ehMotorista
      ? "Relatório de fretes realizados"
      : "Relatório de fretes finalizados";
  const pessoaLabel = ehMotorista ? "Motorista" : "Cliente";
  const colspanTotal = temContraparte ? 5 : 4;

  const trib = opcoes.tributos ? tributosDosFretes(fretes, opcoes.tributos.regime) : null;
  const somaTrib = trib
    ? trib.reduce(
        (a, t) => ({ base: a.base + t.liquido, cbs: a.cbs + t.cbs, ibs: a.ibs + t.ibs }),
        { base: 0, cbs: 0, ibs: 0 },
      )
    : null;
  const moeda = (v: number) => formatCurrencyBRL(Math.round(v * 100) / 100);

  const linhas = fretes
    .map((f, i) => {
      const colContraparte = temContraparte ? `<td>${esc(nomeContraparte(f))}</td>` : "";
      const t = trib?.[i];
      const colTrib = t
        ? f.valorACombinar
          ? `<td class="v">&mdash;</td><td class="v">&mdash;</td><td class="v">&mdash;</td>`
          : `<td class="v">${moeda(t.liquido)}</td><td class="v">${moeda(t.cbs)}<br><small>${formatarPercentual(t.aliquotaCbs)}</small></td><td class="v">${moeda(t.ibs)}<br><small>${formatarPercentual(t.aliquotaIbs)}</small></td>`
        : "";
      return `
      <tr>
        <td>${i + 1}</td>
        <td>${dataTexto(f.dataColeta)}</td>
        <td>${esc(f.cidadeOrigem)}/${esc(f.estadoOrigem)} &rarr; ${esc(f.cidadeDestino)}/${esc(f.estadoDestino)}</td>
        <td>${esc(f.descricaoCarga)}</td>
        ${colContraparte}
        <td class="v">${f.valorACombinar ? "A combinar" : formatCurrencyBRL(f.valorFrete)}</td>
        ${colTrib}
      </tr>`;
    })
    .join("");

  const anos = new Set(fretes.map(anoDoFrete));
  const notaTributos = opcoes.tributos
    ? `<div class="trib">
        <strong>CBS e IBS estimados.</strong> Regime de quem emitiu a nota: ${esc(rotuloRegime(opcoes.tributos.regime))}.
        Serviço: transporte rodoviário de cargas, código NBS ${NBS_FRETE_RODOVIARIO}, tributação integral (CST 000, cClassTrib 000001).
        O valor do frete foi tratado como o total da nota; a base de cálculo é o valor sem CBS e IBS.
        ${anos.has(ANO_INICIO_REFORMA) ? "Em 2026 os valores são de teste e compensados com PIS e Cofins." : ""}
        ${[...anos].some((a) => a < ANO_INICIO_REFORMA) ? "Fretes antes de 2026 não tinham CBS nem IBS." : ""}
        ${esc(AVISO_ESTIMATIVA)}
      </div>`
    : "";
  const colsTribHead = opcoes.tributos
    ? `<th class="v">Base de cálculo</th><th class="v">CBS</th><th class="v">IBS</th>`
    : "";
  const colsTribFoot = somaTrib
    ? `<td class="v"><strong>${moeda(somaTrib.base)}</strong></td><td class="v"><strong>${moeda(somaTrib.cbs)}</strong></td><td class="v"><strong>${moeda(somaTrib.ibs)}</strong></td>`
    : "";

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${titulo} - Trajjeto 163</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 28px; }
    .cab { border-bottom: 3px solid #9eff00; padding-bottom: 12px; margin-bottom: 16px; }
    .marca { font-size: 22px; font-weight: 800; letter-spacing: 1px; }
    .marca span { color: #4a7c00; }
    .sub { font-size: 14px; color: #555; margin-top: 2px; }
    .meta { display: flex; gap: 26px; flex-wrap: wrap; font-size: 12px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #dddddd; padding: 7px 9px; text-align: left; vertical-align: top; }
    th { background: #f3f4f6; }
    td.v, th.v { text-align: right; white-space: nowrap; }
    tfoot td { background: #f9fafb; font-size: 13px; }
    .rod { margin-top: 20px; font-size: 10px; color: #888; text-align: center; }
    .trib { margin-top: 14px; padding: 10px 12px; background: #f6f8f4; border: 1px solid #dfe6d8; border-radius: 6px; font-size: 10.5px; color: #444; line-height: 1.5; }
    small { color: #777; font-size: 10px; }
    @page { margin: 15mm; ${opcoes.tributos ? "size: A4 landscape;" : ""} }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="cab">
    <div class="marca">TRAJJETO <span>163</span></div>
    <div class="sub">${titulo}</div>
  </div>

  <div class="meta">
    <div><strong>${pessoaLabel}:</strong> ${esc(nomePessoa)}</div>
    <div><strong>Gerado em:</strong> ${geradoEm}</div>
    ${periodoTexto ? `<div><strong>Período:</strong> ${esc(periodoTexto)}</div>` : ""}
    <div><strong>Total de fretes:</strong> ${fretes.length}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th><th>Data coleta</th><th>Rota</th><th>Carga</th>${temContraparte ? `<th>${contraparteHead}</th>` : ""}<th class="v">Valor</th>${colsTribHead}
      </tr>
    </thead>
    <tbody>${linhas}</tbody>
    <tfoot>
      <tr>
        <td colspan="${colspanTotal}" class="v"><strong>${ehMotorista ? "Total recebido" : "Total pago"}</strong></td>
        <td class="v"><strong>${formatCurrencyBRL(total)}</strong></td>${colsTribFoot}
      </tr>
    </tfoot>
  </table>
  ${notaTributos}

  <div class="rod">Trajjeto 163 &middot; Fretes entre SP e MS &middot; Documento gerado automaticamente</div>

  <script>
    window.onload = function () { setTimeout(function () { window.print(); }, 350); };
  </script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) {
    alert("Permita pop-ups neste site para gerar o relatório em PDF.");
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

/** Célula da planilha: números com vírgula, textos entre aspas. */
function celula(v: string | number): string {
  if (typeof v === "number") return v.toFixed(2).replace(".", ",");
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

/**
 * Planilha (CSV) para o contador, no padrão que o Excel brasileiro abre direto:
 * separador ponto e vírgula e vírgula nos centavos.
 */
export function baixarPlanilhaRealizados(
  fretes: FreteDoc[],
  nomePessoa: string,
  opcoes: OpcoesRelatorio & { tributos: { regime: RegimeTributario } },
) {
  const { papel = "motorista", nomesPorFrete } = opcoes;
  const ehMotorista = papel === "motorista";
  const trib = tributosDosFretes(fretes, opcoes.tributos.regime);

  const cabecalho = [
    "Data da coleta",
    "Origem",
    "UF origem",
    "Destino",
    "UF destino",
    "Carga",
    ehMotorista ? "Cliente" : "Motorista",
    "Código NBS",
    "Valor do frete (R$)",
    "Base de cálculo (R$)",
    "Alíquota CBS (%)",
    "CBS (R$)",
    "Alíquota IBS (%)",
    "IBS (R$)",
    "CBS + IBS (R$)",
    "Observação",
  ];

  const linhas = fretes.map((f, i) => {
    const t = trib[i];
    const ano = anoDoFrete(f);
    const obs = f.valorACombinar
      ? "Valor combinado fora da plataforma"
      : ano < ANO_INICIO_REFORMA
        ? "Antes da reforma: sem CBS e IBS"
        : t.anoTeste && t.impostos > 0
          ? "Ano de teste: compensado com PIS e Cofins"
          : "";
    return [
      dataTexto(f.dataColeta),
      f.cidadeOrigem,
      f.estadoOrigem,
      f.cidadeDestino,
      f.estadoDestino,
      f.descricaoCarga,
      ehMotorista ? f.clienteNome : (nomesPorFrete?.[f.id] ?? ""),
      NBS_FRETE_RODOVIARIO,
      f.valorACombinar ? 0 : f.valorFrete || 0,
      t.liquido,
      t.aliquotaCbs,
      t.cbs,
      t.aliquotaIbs,
      t.ibs,
      t.impostos,
      obs,
    ]
      .map(celula)
      .join(";");
  });

  const rodape = [
    "",
    celula(`Gerado em ${formatDateBR(Date.now())} por ${nomePessoa} no Trajjeto 163`),
    celula(`Regime de quem emitiu a nota: ${rotuloRegime(opcoes.tributos.regime)}`),
    celula(AVISO_ESTIMATIVA),
  ];

  const csv = "\uFEFF" + [cabecalho.map(celula).join(";"), ...linhas, ...rodape].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const hoje = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `trajjeto-fretes-contador-${hoje}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
