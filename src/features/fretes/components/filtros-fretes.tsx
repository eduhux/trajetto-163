"use client";

import { ROTULO_VEICULO, VEICULOS_DISPONIVEL } from "@/config/disponibilidade";
import { Select } from "@/components/ui/select";

import * as React from "react";
import { useState } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CidadeCombobox } from "@/features/fretes/components/cidade-combobox";
import type { EstadoUF, Urgencia } from "@/types";
import { ESTADOS } from "@/types";

export type Ordenacao = "destaque" | "recentes" | "maior_valor" | "menor_valor";

export interface FiltrosFrete {
  origem: EstadoUF | "";
  destino: EstadoUF | "";
  cidadeOrigem: string;
  cidadeDestino: string;
  urgencia: Urgencia | "";
  veiculo: string;
  valorMin: string;
  valorMax: string;
  busca: string;
  ordenacao: Ordenacao;
}

export const FILTROS_PADRAO: FiltrosFrete = {
  origem: "",
  destino: "",
  cidadeOrigem: "",
  cidadeDestino: "",
  urgencia: "",
  veiculo: "",
  valorMin: "",
  valorMax: "",
  busca: "",
  ordenacao: "destaque",
};

const URGENCIAS: { id: Urgencia | ""; rotulo: string }[] = [
  { id: "", rotulo: "Todas" },
  { id: "normal", rotulo: "Normal" },
  { id: "urgente", rotulo: "Urgente" },
  { id: "imediato", rotulo: "Imediato" },
];

const ORDENS: { id: Ordenacao; rotulo: string }[] = [
  { id: "destaque", rotulo: "Destaques primeiro" },
  { id: "recentes", rotulo: "Mais recentes" },
  { id: "maior_valor", rotulo: "Maior valor" },
  { id: "menor_valor", rotulo: "Menor valor" },
];

/** Select em pílula, do tamanho do conteúdo. */
function SelectPilula({
  rotulo,
  value,
  onChange,
  children,
  ativo,
  className,
}: {
  rotulo: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  ativo?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex h-10 shrink-0 items-center rounded-full border bg-card pl-3.5 pr-8 text-sm transition-colors",
        ativo ? "border-trajetto/40 bg-trajetto/[0.06]" : "border-input hover:border-foreground/30",
        className,
      )}
    >
      <span className="mr-1.5 text-xs text-muted-foreground">{rotulo}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0"
        aria-label={rotulo}
      >
        {children}
      </select>
      <span className="pointer-events-none font-medium text-foreground">
        {/* texto da opção escolhida */}
        <OpcaoEscolhida value={value}>{children}</OpcaoEscolhida>
      </span>
      <ChevronDown className="pointer-events-none absolute right-3 size-3.5 text-muted-foreground" />
    </label>
  );
}

/** Mostra o texto da <option> escolhida dentro da pílula. */
function OpcaoEscolhida({ value, children }: { value: string; children: React.ReactNode }) {
  let texto = "";
  React.Children.forEach(children, (c) => {
    if (React.isValidElement<{ value: string; children: React.ReactNode }>(c) && c.props.value === value) {
      texto = String(c.props.children);
    }
  });
  return <>{texto}</>;
}

/** Quantos filtros do painel "Mais filtros" estão ligados. */
function filtrosExtras(f: FiltrosFrete): number {
  return [f.cidadeOrigem, f.cidadeDestino, f.urgencia, f.veiculo, f.valorMin, f.valorMax].filter(Boolean).length;
}

function temFiltroAtivo(f: FiltrosFrete): boolean {
  return (
    !!f.origem ||
    !!f.destino ||
    !!f.cidadeOrigem ||
    !!f.cidadeDestino ||
    !!f.urgencia ||
    !!f.veiculo ||
    !!f.valorMin ||
    !!f.valorMax ||
    !!f.busca.trim() ||
    f.ordenacao !== "destaque"
  );
}

const fmtValor = (v: string) => Number(v).toLocaleString("pt-BR");

/**
 * Filtros em uma barra só: busca, rota e ordem à vista; cidade, urgência e
 * valor ficam em "Mais filtros". Os filtros ligados aparecem como etiquetas
 * que se removem com um toque.
 */
export function FiltrosFretes({
  valor,
  onChange,
}: {
  valor: FiltrosFrete;
  onChange: (f: FiltrosFrete) => void;
}) {
  const [mais, setMais] = useState(false);

  function set<K extends keyof FiltrosFrete>(k: K, v: FiltrosFrete[K]) {
    onChange({ ...valor, [k]: v });
  }

  const extras = filtrosExtras(valor);

  // Etiquetas dos filtros ligados, cada uma com seu jeito de desligar.
  const chips: { rotulo: string; limpar: () => void }[] = [];
  if (valor.origem)
    chips.push({
      rotulo: `Saindo de ${valor.cidadeOrigem || valor.origem}`,
      limpar: () => onChange({ ...valor, origem: "", cidadeOrigem: "" }),
    });
  if (valor.destino)
    chips.push({
      rotulo: `Indo para ${valor.cidadeDestino || valor.destino}`,
      limpar: () => onChange({ ...valor, destino: "", cidadeDestino: "" }),
    });
  if (valor.urgencia)
    chips.push({
      rotulo: URGENCIAS.find((u) => u.id === valor.urgencia)?.rotulo ?? "",
      limpar: () => set("urgencia", ""),
    });
  if (valor.veiculo)
    chips.push({ rotulo: ROTULO_VEICULO[valor.veiculo] ?? valor.veiculo, limpar: () => set("veiculo", "") });
  if (valor.valorMin) chips.push({ rotulo: `A partir de R$ ${fmtValor(valor.valorMin)}`, limpar: () => set("valorMin", "") });
  if (valor.valorMax) chips.push({ rotulo: `Até R$ ${fmtValor(valor.valorMax)}`, limpar: () => set("valorMax", "") });

  return (
    <div>
      {/* Barra principal */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar carga ou cidade: soja, paletes, Dourados..."
            value={valor.busca}
            onChange={(e) => set("busca", e.target.value)}
            className="h-10 rounded-full pl-10"
          />
        </div>

        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          <SelectPilula
            rotulo="De"
            value={valor.origem}
            ativo={!!valor.origem}
            onChange={(v) => onChange({ ...valor, origem: v as FiltrosFrete["origem"], cidadeOrigem: "" })}
          >
            <option value="">SP ou MS</option>
            {ESTADOS.map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </SelectPilula>
          <SelectPilula
            rotulo="Para"
            value={valor.destino}
            ativo={!!valor.destino}
            onChange={(v) => onChange({ ...valor, destino: v as FiltrosFrete["destino"], cidadeDestino: "" })}
          >
            <option value="">SP ou MS</option>
            {ESTADOS.map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </SelectPilula>
          <SelectPilula
            rotulo="Ordem"
            value={valor.ordenacao}
            onChange={(v) => set("ordenacao", v as Ordenacao)}
          >
            {ORDENS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.rotulo}
              </option>
            ))}
          </SelectPilula>

          <button
            type="button"
            onClick={() => setMais((v) => !v)}
            aria-expanded={mais}
            className={cn(
              "order-first flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors lg:order-none",
              mais || extras > 0
                ? "border-carbon-900 bg-carbon-900 text-white"
                : "border-input bg-card hover:border-foreground/30",
            )}
          >
            <SlidersHorizontal className="size-4" />
            Mais filtros
            {extras > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-[#4cc488] font-mono text-[11px] font-semibold text-carbon-900">
                {extras}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mais filtros */}
      {mais && (
        <div className="surface mt-3 grid gap-4 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="mb-1.5 block text-xs text-muted-foreground">Cidade de origem</span>
            {valor.origem ? (
              <CidadeCombobox
                estado={valor.origem}
                value={valor.cidadeOrigem}
                onChange={(c) => set("cidadeOrigem", c)}
              />
            ) : (
              <p className="flex h-10 items-center text-xs text-muted-foreground">Escolha o estado em &quot;De&quot;</p>
            )}
          </div>
          <div>
            <span className="mb-1.5 block text-xs text-muted-foreground">Cidade de destino</span>
            {valor.destino ? (
              <CidadeCombobox
                estado={valor.destino}
                value={valor.cidadeDestino}
                onChange={(c) => set("cidadeDestino", c)}
              />
            ) : (
              <p className="flex h-10 items-center text-xs text-muted-foreground">Escolha o estado em &quot;Para&quot;</p>
            )}
          </div>
          <div>
            <span className="mb-1.5 block text-xs text-muted-foreground">Urgência</span>
            <div className="flex flex-wrap gap-1.5">
              {URGENCIAS.map((u) => (
                <button
                  key={u.id || "todas"}
                  type="button"
                  onClick={() => set("urgencia", u.id)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-xs transition-colors",
                    valor.urgencia === u.id
                      ? "border-carbon-900 bg-carbon-900 text-white"
                      : "border-input bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {u.rotulo}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-xs text-muted-foreground">Meu caminhão</span>
            <Select value={valor.veiculo} onChange={(e) => set("veiculo", e.target.value)} className="h-10">
              <option value="">Qualquer</option>
              {VEICULOS_DISPONIVEL.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.rotulo}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <span className="mb-1.5 block text-xs text-muted-foreground">Valor do frete (R$)</span>
            <div className="flex items-center gap-2">
              <Input
                inputMode="numeric"
                placeholder="Mínimo"
                value={valor.valorMin}
                onChange={(e) => set("valorMin", e.target.value.replace(/[^\d]/g, ""))}
                className="h-10"
              />
              <span className="text-muted-foreground">a</span>
              <Input
                inputMode="numeric"
                placeholder="Máximo"
                value={valor.valorMax}
                onChange={(e) => set("valorMax", e.target.value.replace(/[^\d]/g, ""))}
                className="h-10"
              />
            </div>
          </div>
        </div>
      )}

      {/* Filtros ligados */}
      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button
              key={c.rotulo}
              type="button"
              onClick={c.limpar}
              className="group flex h-7 items-center gap-1 rounded-full bg-carbon-900/[0.06] pl-3 pr-2 text-xs text-foreground transition-colors hover:bg-carbon-900/[0.1]"
            >
              {c.rotulo}
              <X className="size-3.5 text-muted-foreground group-hover:text-foreground" />
            </button>
          ))}
          {temFiltroAtivo(valor) && (
            <button
              type="button"
              onClick={() => onChange(FILTROS_PADRAO)}
              className="ml-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Limpar tudo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
