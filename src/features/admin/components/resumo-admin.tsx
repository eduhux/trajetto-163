"use client";

import { formatCurrencyBRL } from "@/lib/utils";
import type { AdminResumo } from "@/features/admin/services/admin-service";
import type { AbaAdmin } from "./abas";

interface Item {
  rotulo: string;
  valor: string;
  sub?: string;
  aba?: AbaAdmin;
  alerta?: boolean;
}

/**
 * Visão geral do negócio numa faixa grafite: quantas pessoas, quanto entra
 * e o que está esperando você. Clicar num número abre a aba dele.
 */
export function ResumoAdmin({ r, onAbrir }: { r: AdminResumo; onAbrir: (a: AbaAdmin) => void }) {
  const itens: Item[] = [
    { rotulo: "Usuários", valor: String(r.usuarios), sub: `${r.novos7d} novos na semana`, aba: "usuarios" },
    { rotulo: "Fretes ativos", valor: String(r.fretesAtivos), aba: "fretes" },
    {
      rotulo: "Motoristas para conferir",
      valor: String(r.motoristasPendentes),
      aba: "motoristas",
      alerta: r.motoristasPendentes > 0,
    },
    {
      rotulo: "Denúncias abertas",
      valor: String(r.denunciasAbertas),
      aba: "denuncias",
      alerta: r.denunciasAbertas > 0,
    },
    {
      rotulo: "Assinantes pagantes",
      valor: String(r.premiumPagos),
      sub:
        r.cancelamentos30d === 0
          ? "nenhum cancelamento em 30 dias"
          : `${r.cancelamentos30d} ${r.cancelamentos30d === 1 ? "cancelou" : "cancelaram"} em 30 dias`,
      aba: "assinantes",
    },
    { rotulo: "Premium de cortesia", valor: String(r.cortesias), aba: "assinantes" },
    {
      rotulo: "Receita por mês",
      valor: formatCurrencyBRL(r.receitaMensal),
      sub: "plano anual dividido por 12",
      aba: "assinantes",
    },
    {
      rotulo: "Por usuário",
      valor: r.usuarios ? formatCurrencyBRL(r.receitaMensal / r.usuarios) : formatCurrencyBRL(0),
      sub: "receita média por conta",
    },
  ];

  return (
    <section
      aria-label="Visão geral"
      className="faixa-grafite overflow-hidden rounded-2xl bg-carbon-900 text-white shadow-[0_24px_48px_-28px_rgba(22,26,23,0.7)]"
    >
      <div className="grid grid-cols-2 sm:grid-cols-4">
        {itens.map((i, n) => {
          const conteudo = (
            <>
              <p className="flex items-center gap-1.5 text-[11px] leading-snug text-white/55 sm:text-xs">
                {i.alerta && <span className="size-1.5 shrink-0 rounded-full bg-[#f2b134]" />}
                {i.rotulo}
              </p>
              <p className="tabular mt-auto truncate pt-3 font-mono text-2xl font-medium leading-none tracking-tight sm:text-[2rem]">
                {i.valor}
              </p>
              <p className="mt-2 h-4 truncate text-[11px] text-white/45">{i.sub ?? ""}</p>
            </>
          );
          const borda = [
            "flex min-h-[112px] min-w-0 flex-col px-4 py-4 text-left sm:px-5",
            n % 2 === 1 ? "border-l border-white/10" : "",
            n % 4 !== 0 ? "sm:border-l sm:border-white/10" : "sm:border-l-0",
            n >= 2 ? "border-t border-white/10" : "",
            n < 4 ? "sm:border-t-0" : "sm:border-t sm:border-white/10",
          ].join(" ");
          return i.aba ? (
            <button
              key={i.rotulo}
              type="button"
              onClick={() => onAbrir(i.aba!)}
              className={`${borda} transition-colors hover:bg-white/[0.04]`}
            >
              {conteudo}
            </button>
          ) : (
            <div key={i.rotulo} className={borda}>
              {conteudo}
            </div>
          );
        })}
      </div>
    </section>
  );
}
