"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { formatCurrencyBRL, cn } from "@/lib/utils";
import type { DadosAdmin } from "@/features/admin/services/admin-service";
import type { AbaAdmin } from "./abas";

const DIA = 24 * 60 * 60 * 1000;

function inicioDoDia(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const CARTAO =
  "rounded-2xl border border-foreground/[0.08] bg-card p-4 shadow-[0_1px_2px_rgba(22,26,23,0.04)] sm:p-5";

/* Cartão de número ------------------------------------------------- */

function Numero({
  rotulo,
  valor,
  chip,
  chipTom = "neutro",
  rodape,
  onClick,
}: {
  rotulo: string;
  valor: string;
  chip?: string;
  chipTom?: "bom" | "alerta" | "neutro";
  rodape?: string;
  onClick?: () => void;
}) {
  const conteudo = (
    <>
      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground sm:text-sm">
        {rotulo}
        {onClick && (
          <ArrowUpRight className="size-4 text-muted-foreground/40 transition-colors group-hover:text-foreground" />
        )}
      </span>
      <span className="tabular mt-3 truncate font-mono text-[1.7rem] font-medium leading-none tracking-tight text-foreground sm:text-[2rem]">
        {valor}
      </span>
      <span className="mt-3 flex min-h-5 flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground sm:text-xs">
        {chip && (
          <span
            className={cn(
              "tabular rounded-md px-1.5 py-0.5 font-mono font-medium",
              chipTom === "bom" && "bg-[#15803d]/10 text-[#15803d]",
              chipTom === "alerta" && "bg-[#f2b134]/15 text-[#9a6508]",
              chipTom === "neutro" && "bg-foreground/[0.05] text-foreground/70",
            )}
          >
            {chip}
          </span>
        )}
        {rodape}
      </span>
    </>
  );
  const classe = cn("group flex min-w-0 flex-col text-left", CARTAO);
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        classe,
        "transition-all hover:-translate-y-px hover:border-foreground/15 hover:shadow-[0_14px_28px_-20px_rgba(22,26,23,0.45)]",
      )}
    >
      {conteudo}
    </button>
  ) : (
    <div className={classe}>{conteudo}</div>
  );
}

/* Gráfico ----------------------------------------------------------- */

function Grafico({ dados }: { dados: DadosAdmin }) {
  const [serie, setSerie] = useState<"usuarios" | "fretes">("usuarios");
  const [foco, setFoco] = useState<number | null>(null);

  const dias = useMemo(() => {
    const hoje = inicioDoDia(Date.now());
    const base = Array.from({ length: 30 }, (_, i) => ({ dia: hoje - (29 - i) * DIA, qtd: 0 }));
    const datas =
      serie === "usuarios" ? dados.usuarios.map((u) => u.criadoEm) : dados.fretes.map((f) => f.criadoEm);
    for (const ms of datas) {
      const i = Math.round((inicioDoDia(ms) - base[0].dia) / DIA);
      if (i >= 0 && i < 30) base[i].qtd++;
    }
    return base;
  }, [dados, serie]);

  const total = dias.reduce((s, d) => s + d.qtd, 0);
  const semana = dias.slice(23).reduce((s, d) => s + d.qtd, 0);
  const anterior = dias.slice(16, 23).reduce((s, d) => s + d.qtd, 0);
  const maximo = Math.max(1, ...dias.map((d) => d.qtd));
  const ativo = foco !== null ? dias[foco] : null;
  const fmtDia = (ms: number) =>
    new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");

  return (
    <section className={cn("flex flex-col", CARTAO)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium">
            {serie === "usuarios" ? "Novos cadastros" : "Fretes publicados"}
            <span className="rounded-md bg-foreground/[0.05] px-1.5 py-0.5 text-[11px] font-normal text-muted-foreground">
              30 dias
            </span>
          </p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="tabular font-mono text-[2rem] font-medium leading-none tracking-tight">
              {ativo ? ativo.qtd : total}
            </span>
            <span className="text-xs text-muted-foreground">
              {ativo ? `em ${fmtDia(ativo.dia)}` : `${semana} nesta semana, ${anterior} na anterior`}
            </span>
          </p>
        </div>
        <div className="inline-flex rounded-full border border-foreground/[0.08] bg-background p-0.5 text-xs">
          {(["usuarios", "fretes"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSerie(s)}
              className={cn(
                "rounded-full px-3 py-1.5 transition-colors",
                serie === s ? "bg-carbon-900 text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s === "usuarios" ? "Cadastros" : "Fretes"}
            </button>
          ))}
        </div>
      </div>

      {/* Últimos 7 dias em verde, o resto em cinza */}
      <div className="relative mt-6 min-h-40 flex-1 sm:min-h-48">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          {[0, 1, 2, 3].map((l) => (
            <span key={l} className="border-t border-dashed border-foreground/[0.07]" />
          ))}
        </div>
        <div className="absolute inset-0 flex items-end gap-[3px] sm:gap-1" onMouseLeave={() => setFoco(null)}>
          {dias.map((d, i) => {
            const recente = i >= 23;
            const altura = d.qtd === 0 ? 2 : Math.max(8, (d.qtd / maximo) * 100);
            return (
              <button
                key={d.dia}
                type="button"
                onMouseEnter={() => setFoco(i)}
                onFocus={() => setFoco(i)}
                onClick={() => setFoco(foco === i ? null : i)}
                aria-label={`${fmtDia(d.dia)}: ${d.qtd}`}
                className="flex h-full flex-1 items-end"
              >
                <span
                  className={cn(
                    "block w-full rounded-t-[4px] transition-[height,background-color] duration-500",
                    recente ? "bg-trajetto" : "bg-foreground/[0.12]",
                    foco === i && (recente ? "bg-trajetto-300" : "bg-foreground/25"),
                  )}
                  style={{ height: `${altura}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="tabular mt-2 flex justify-between font-mono text-[10px] text-muted-foreground sm:text-[11px]">
        <span>{fmtDia(dias[0].dia)}</span>
        <span>{fmtDia(dias[15].dia)}</span>
        <span>hoje</span>
      </div>
    </section>
  );
}

/* Para hoje --------------------------------------------------------- */

function ParaHoje({ dados, onAbrir }: { dados: DadosAdmin; onAbrir: (a: AbaAdmin) => void }) {
  const r = dados.resumo;
  const agora = Date.now();
  const vencendo = dados.assinantes.filter(
    (a) => a.cortesia && a.expiraEm > 0 && a.expiraEm - agora < 7 * DIA,
  ).length;
  const recusados = dados.motoristas.filter((m) => m.recusado).length;

  const itens: { rotulo: string; detalhe: string; qtd: number; aba: AbaAdmin; urgente: boolean }[] = [
    {
      rotulo: "Conferir motoristas",
      detalhe: "pedir CNH e documento pelo WhatsApp",
      qtd: r.motoristasPendentes,
      aba: "motoristas",
      urgente: r.motoristasPendentes > 0,
    },
    {
      rotulo: "Analisar denúncias",
      detalhe: "golpe e frete falso primeiro",
      qtd: r.denunciasAbertas,
      aba: "denuncias",
      urgente: r.denunciasAbertas > 0,
    },
    {
      rotulo: "Cortesias acabando",
      detalhe: "vencem nos próximos 7 dias",
      qtd: vencendo,
      aba: "assinantes",
      urgente: false,
    },
    {
      rotulo: "Cadastros recusados",
      detalhe: "esperando o motorista corrigir",
      qtd: recusados,
      aba: "motoristas",
      urgente: false,
    },
  ];
  const pendentes = itens.filter((i) => i.urgente).length;

  return (
    <section className={CARTAO}>
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium">Para hoje</p>
        <p className="text-xs text-muted-foreground">
          {pendentes === 0 ? "tudo em dia" : `${pendentes} ${pendentes === 1 ? "pendência" : "pendências"}`}
        </p>
      </div>
      <ul className="mt-2 divide-y divide-foreground/[0.06]">
        {itens.map((i) => (
          <li key={i.rotulo}>
            <button type="button" onClick={() => onAbrir(i.aba)} className="group flex w-full items-center gap-3 py-2.5 text-left">
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border",
                  i.urgente ? "border-[#e0a02a] bg-[#f2b134]/15" : "border-foreground/15",
                )}
              >
                {i.urgente && <span className="size-1.5 rounded-full bg-[#d4920f]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{i.rotulo}</span>
                <span className="block truncate text-xs text-muted-foreground">{i.detalhe}</span>
              </span>
              <span className={cn("tabular font-mono text-sm", i.qtd === 0 ? "text-muted-foreground/50" : "font-medium")}>
                {i.qtd}
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground/30 transition-all group-hover:translate-x-0.5 group-hover:text-foreground" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* Composição -------------------------------------------------------- */

function Barra({ partes }: { partes: { rotulo: string; qtd: number; cor: string }[] }) {
  const total = Math.max(1, partes.reduce((s, p) => s + p.qtd, 0));
  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-foreground/[0.05]">
        {partes
          .filter((p) => p.qtd > 0)
          .map((p) => (
            <span key={p.rotulo} className={p.cor} style={{ width: `${(p.qtd / total) * 100}%` }} />
          ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {partes.map((p) => (
          <span key={p.rotulo} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={cn("size-2 rounded-full", p.cor)} />
            {p.rotulo}
            <span className="tabular font-mono text-foreground">{p.qtd}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Composicao({ dados }: { dados: DadosAdmin }) {
  const r = dados.resumo;
  return (
    <section className={cn("space-y-5", CARTAO)}>
      <div>
        <p className="mb-3 text-sm font-medium">Quem usa</p>
        <Barra
          partes={[
            { rotulo: "Motoristas", qtd: r.motoristas, cor: "bg-trajetto" },
            { rotulo: "Clientes", qtd: Math.max(0, r.usuarios - r.motoristas), cor: "bg-foreground/25" },
          ]}
        />
      </div>
      <div>
        <p className="mb-3 text-sm font-medium">Planos</p>
        <Barra
          partes={[
            { rotulo: "Pagantes", qtd: r.premiumPagos, cor: "bg-[#d4920f]" },
            { rotulo: "Cortesia", qtd: r.cortesias, cor: "bg-[#f2c66d]" },
            { rotulo: "Gratuito", qtd: Math.max(0, r.usuarios - r.premiumPagos - r.cortesias), cor: "bg-foreground/15" },
          ]}
        />
      </div>
    </section>
  );
}

/* Painel ------------------------------------------------------------ */

/** Visão geral do admin: frase do dia, números, gráfico e pendências. */
export function PainelAdmin({ dados, onAbrir }: { dados: DadosAdmin; onAbrir: (a: AbaAdmin) => void }) {
  const r = dados.resumo;
  const hoje = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  const partes: string[] = [];
  if (r.motoristasPendentes)
    partes.push(
      `${r.motoristasPendentes} ${r.motoristasPendentes === 1 ? "motorista espera" : "motoristas esperam"} conferência`,
    );
  if (r.denunciasAbertas)
    partes.push(`${r.denunciasAbertas} ${r.denunciasAbertas === 1 ? "denúncia aberta" : "denúncias abertas"}`);
  const frase = partes.length ? partes.join(" e ") + "." : "Nada pendente. O corredor está tranquilo.";

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-muted-foreground first-letter:uppercase">{hoje}</p>
        <p className="mt-1 text-lg">{frase}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Numero
          rotulo="Usuários"
          valor={String(r.usuarios)}
          chip={`+${r.novos7d}`}
          chipTom={r.novos7d > 0 ? "bom" : "neutro"}
          rodape="na semana"
          onClick={() => onAbrir("usuarios")}
        />
        <Numero rotulo="Fretes ativos" valor={String(r.fretesAtivos)} rodape="anunciados agora" onClick={() => onAbrir("fretes")} />
        <Numero
          rotulo="Assinantes"
          valor={String(r.premiumPagos)}
          chip={r.cancelamentos30d ? `-${r.cancelamentos30d}` : undefined}
          chipTom="alerta"
          rodape={
            r.cancelamentos30d
              ? "cancelaram em 30 dias"
              : `${r.cortesias} ${r.cortesias === 1 ? "cortesia" : "cortesias"}`
          }
          onClick={() => onAbrir("assinantes")}
        />
        <Numero
          rotulo="Receita por mês"
          valor={formatCurrencyBRL(r.receitaMensal)}
          rodape={`${formatCurrencyBRL(r.receitaMensal * 12)} por ano`}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.7fr_1fr] lg:gap-4">
        <Grafico dados={dados} />
        <div className="space-y-3 lg:space-y-4">
          <ParaHoje dados={dados} onAbrir={onAbrir} />
          <Composicao dados={dados} />
        </div>
      </div>
    </div>
  );
}
