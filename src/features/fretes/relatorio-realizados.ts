"use client";

import { Timestamp } from "firebase/firestore";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import type { FreteDoc } from "@/types";
import { SIMBOLO } from "@/components/shared/logo";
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
          : `<td class="v mono">${moeda(t.liquido)}</td><td class="v mono">${moeda(t.cbs)}<small>${formatarPercentual(t.aliquotaCbs)}</small></td><td class="v mono">${moeda(t.ibs)}<small>${formatarPercentual(t.aliquotaIbs)}</small></td>`
        : "";
      return `
      <tr>
        <td class="n mono">${i + 1}</td>
        <td class="mono">${dataTexto(f.dataColeta)}</td>
        <td class="rota">${esc(f.cidadeOrigem.trim())} <span class="uf">${esc(f.estadoOrigem)}</span> &rarr; ${esc(f.cidadeDestino.trim())} <span class="uf">${esc(f.estadoDestino)}</span></td>
        <td>${esc(f.descricaoCarga)}</td>
        ${colContraparte}
        <td class="v mono">${f.valorACombinar ? "A combinar" : formatCurrencyBRL(f.valorFrete)}</td>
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
    ? `<td class="v mono">${moeda(somaTrib.base)}</td><td class="v mono">${moeda(somaTrib.cbs)}</td><td class="v mono">${moeda(somaTrib.ibs)}</td>`
    : "";

  const totalImpostos = somaTrib ? somaTrib.cbs + somaTrib.ibs : 0;
  const resumo = [
    { rotulo: "Fretes", valor: String(fretes.length) },
    { rotulo: ehMotorista ? "Total recebido" : "Total pago", valor: formatCurrencyBRL(total) },
    ...(somaTrib
      ? [
          { rotulo: "Base de cálculo", valor: moeda(somaTrib.base) },
          { rotulo: "CBS + IBS estimados", valor: moeda(totalImpostos), destaque: true },
        ]
      : []),
  ];

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${titulo} - Trajjeto 163</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: Barlow, Arial, sans-serif; color: #1f2421; margin: 0; padding: 28px; background: #fff; font-size: 12px; }
    .mono { font-family: "JetBrains Mono", ui-monospace, monospace; font-variant-numeric: tabular-nums; }

    .topo { background: #1f2421; color: #fff; border-radius: 14px; padding: 20px 24px; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; flex-wrap: wrap; }
    .logo { display: flex; align-items: center; gap: 10px; color: #4cc488; }
    .logo svg { height: 30px; width: auto; }
    .logo b { font-family: Barlow, Arial, sans-serif; font-weight: 600; font-size: 22px; letter-spacing: -0.01em; }
    .titulo { margin-top: 14px; font-family: "Barlow Semi Condensed", Barlow, sans-serif; font-weight: 500; font-size: 22px; letter-spacing: -0.01em; }
    .meta { display: flex; gap: 22px; flex-wrap: wrap; font-size: 11px; color: rgba(255,255,255,.6); }
    .meta div span { display: block; color: #fff; font-size: 12.5px; margin-top: 2px; }

    .resumo { display: grid; grid-template-columns: repeat(${resumo.length}, 1fr); gap: 10px; margin: 14px 0; }
    .card { border: 1px solid #e3e0d7; border-radius: 12px; padding: 12px 14px; background: #f7f5f0; }
    .card p { margin: 0; font-size: 11px; color: #5f655f; }
    .card strong { display: block; margin-top: 4px; font-size: 17px; font-weight: 500; }
    .card.dest { background: #0b6b3a; border-color: #0b6b3a; color: #fff; }
    .card.dest p { color: rgba(255,255,255,.75); }

    table { width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e3e0d7; border-radius: 12px; overflow: hidden; }
    th { background: #f4f2ec; color: #5f655f; font-weight: 500; font-size: 11px; text-align: left; padding: 9px 10px; border-bottom: 1px solid #e3e0d7; }
    td { padding: 9px 10px; border-bottom: 1px solid #eeebe4; vertical-align: top; }
    tbody tr:last-child td { border-bottom: 1px solid #e3e0d7; }
    td.v, th.v { text-align: right; white-space: nowrap; }
    td.n { color: #7d7d76; }
    .rota { font-weight: 500; }
    .uf { color: #7d7d76; font-size: 10.5px; }
    small { display: block; color: #7d7d76; font-size: 9.5px; }
    tfoot td { background: #f7f5f0; font-weight: 600; border-bottom: 0; }
    tfoot td.verde { color: #0b6b3a; }

    .trib { margin-top: 14px; padding: 12px 14px; background: #f7f5f0; border: 1px solid #e3e0d7; border-left: 3px solid #e8a317; border-radius: 10px; font-size: 10.5px; color: #474c48; line-height: 1.55; }
    .rod { margin-top: 18px; display: flex; justify-content: space-between; font-size: 10px; color: #7d7d76; }
    @page { margin: 12mm; ${opcoes.tributos ? "size: A4 landscape;" : ""} }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="topo">
    <div>
      <div class="logo">
        <svg viewBox="0 0 25273.94 23754.79" fill="currentColor" fill-rule="evenodd"><path d="${SIMBOLO}"/></svg>
        <b>TRAJJETO 163</b>
      </div>
      <div class="titulo">${titulo}</div>
    </div>
    <div class="meta">
      <div>${pessoaLabel}<span>${esc(nomePessoa)}</span></div>
      ${periodoTexto ? `<div>Período<span class="mono">${esc(periodoTexto)}</span></div>` : ""}
      <div>Gerado em<span class="mono">${geradoEm}</span></div>
    </div>
  </div>

  <div class="resumo">
    ${resumo
      .map(
        (r) =>
          `<div class="card${"destaque" in r && r.destaque ? " dest" : ""}"><p>${r.rotulo}</p><strong class="mono">${r.valor}</strong></div>`,
      )
      .join("")}
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th><th>Coleta</th><th>Rota</th><th>Carga</th>${temContraparte ? `<th>${contraparteHead}</th>` : ""}<th class="v">Valor</th>${colsTribHead}
      </tr>
    </thead>
    <tbody>${linhas}</tbody>
    <tfoot>
      <tr>
        <td colspan="${colspanTotal}" class="v">${ehMotorista ? "Total recebido" : "Total pago"}</td>
        <td class="v mono verde">${formatCurrencyBRL(total)}</td>${colsTribFoot}
      </tr>
    </tfoot>
  </table>
  ${notaTributos}

  <div class="rod">
    <span>Trajjeto 163 · Fretes entre MS, MT, SP e MG</span>
    <span>Documento gerado automaticamente pela plataforma</span>
  </div>

  <script>
    window.onload = function () {
      var imprimir = function () { setTimeout(function () { window.print(); }, 250); };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(imprimir); else imprimir();
    };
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
