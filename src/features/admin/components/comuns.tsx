"use client";

import { useState, type ReactNode } from "react";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Caixa de busca + filtros em pílula, iguais em todas as abas. */
export function BarraFiltro<T extends string>({
  busca,
  onBusca,
  placeholder,
  filtros,
  filtro,
  onFiltro,
  total,
}: {
  busca: string;
  onBusca: (v: string) => void;
  placeholder: string;
  filtros: { id: T; rotulo: string; qtd?: number }[];
  filtro: T;
  onFiltro: (v: T) => void;
  total: number;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <label className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={busca}
          onChange={(e) => onBusca(e.target.value)}
          placeholder={placeholder}
          className="h-10 w-full rounded-xl border border-foreground/[0.1] bg-card pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-trajetto/50"
        />
      </label>
      <div className="flex flex-wrap items-center gap-1.5">
        {filtros.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onFiltro(f.id)}
            className={cn(
              "h-8 rounded-full border px-3 text-xs transition-colors",
              filtro === f.id
                ? "border-carbon-900 bg-carbon-900 text-white"
                : "border-foreground/[0.1] bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {f.rotulo}
            {f.qtd !== undefined && <span className="tabular ml-1.5 font-mono opacity-70">{f.qtd}</span>}
          </button>
        ))}
        <span className="tabular ml-1 font-mono text-xs text-muted-foreground">{total} na lista</span>
      </div>
    </div>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="py-12 text-center text-sm text-muted-foreground">{children}</p>;
}

export function Cartao({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-foreground/[0.08] bg-card p-4 shadow-[0_14px_30px_-24px_rgba(22,26,23,0.5)] sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Pede um texto (motivo) antes de executar a ação. */
export function DialogoTexto({
  aberto,
  onFechar,
  titulo,
  descricao,
  rotuloBotao,
  obrigatorio = true,
  sugestoes = [],
  perigo = false,
  onConfirmar,
}: {
  aberto: boolean;
  onFechar: () => void;
  titulo: string;
  descricao: string;
  rotuloBotao: string;
  obrigatorio?: boolean;
  sugestoes?: string[];
  perigo?: boolean;
  onConfirmar: (texto: string) => Promise<void>;
}) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function confirmar() {
    setEnviando(true);
    try {
      await onConfirmar(texto.trim());
      setTexto("");
      onFechar();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && onFechar()}>
      <DialogContent>
        <DialogTitle className="font-display text-lg font-medium">{titulo}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">{descricao}</DialogDescription>
        {sugestoes.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {sugestoes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTexto(s)}
                className="rounded-full border border-foreground/[0.1] bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <Textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={3}
          maxLength={300}
          className="mt-3"
          placeholder={obrigatorio ? "Escreva o motivo" : "Observação (opcional)"}
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onFechar}>
            Voltar
          </Button>
          <Button
            variant={perigo ? "destructive" : "primary"}
            size="sm"
            disabled={enviando || (obrigatorio && !texto.trim())}
            onClick={confirmar}
          >
            {enviando && <Loader2 className="size-4 animate-spin" />}
            {rotuloBotao}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
