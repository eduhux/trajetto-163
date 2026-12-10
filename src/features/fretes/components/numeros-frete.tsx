import { BellRing, Eye, MessageCircle } from "lucide-react";
import type { FreteDoc } from "@/types";

/** Alcance do frete para quem anunciou: alertas, visualizações e contatos. */
export function NumerosFrete({ frete }: { frete: FreteDoc }) {
  const itens = [
    { icone: BellRing, valor: frete.alertados ?? 0, rotulo: (n: number) => (n === 1 ? "recebeu alerta" : "receberam alerta") },
    { icone: Eye, valor: frete.visualizacoes ?? 0, rotulo: (n: number) => (n === 1 ? "visualização" : "visualizações") },
    { icone: MessageCircle, valor: frete.contatosRecebidos ?? 0, rotulo: (n: number) => (n === 1 ? "chamou" : "chamaram") },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary/60 p-2.5">
      {itens.map(({ icone: Icone, valor, rotulo }) => (
        <div key={rotulo(2)} className="min-w-0 text-center">
          <p className="flex items-center justify-center gap-1.5 font-mono text-base font-medium tabular-nums">
            <Icone className="size-3.5 text-muted-foreground" />
            {valor.toLocaleString("pt-BR")}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{rotulo(valor)}</p>
        </div>
      ))}
    </div>
  );
}
