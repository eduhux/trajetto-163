"use client";

import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { aliquotasDoAno, ANO_PADRAO } from "@/config/tributos";
import { formatarPercentual } from "@/lib/tributos/calculo";
import { cn } from "@/lib/utils";

const PONTOS = [
  {
    titulo: "Quem paga é quem carrega",
    texto:
      "A CBS e o IBS de qualquer frete são de quem presta o serviço: a transportadora ou o motorista que emite a nota do frete. O cliente paga o valor combinado e pronto.",
  },
  {
    titulo: "O Trajjeto não cobra nada do frete",
    texto:
      "O valor do anúncio é combinado direto entre cliente e motorista. A plataforma não desconta imposto, não cobra comissão e não recolhe tributo por ninguém.",
  },
  {
    titulo: "O valor anunciado é o total",
    texto:
      "Se você emite nota como empresa no regime normal, uma parte desse total vai para a CBS e o IBS. Por isso vale saber quanto sobra antes de fechar o frete.",
  },
  {
    titulo: "Autônomo, Simples e MEI são diferentes",
    texto:
      "Caminhoneiro autônomo pessoa física, em geral, não recolhe CBS e IBS. No Simples Nacional e no MEI, o imposto já vai dentro da guia mensal (DAS).",
  },
];

/** Link "Quem paga o imposto do frete?" que abre a explicação. */
export function EntendaImposto({
  valor,
  className,
}: {
  /** Valor do frete, para abrir a calculadora já preenchida. */
  valor?: number;
  className?: string;
}) {
  const ano = aliquotasDoAno(ANO_PADRAO);
  const href = valor && valor > 0 ? `/frete-liquido?valor=${valor}` : "/frete-liquido";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 text-xs text-muted-foreground underline decoration-dotted underline-offset-4 transition-colors hover:text-foreground",
            className,
          )}
        >
          <CircleHelp className="size-3.5" /> Quem paga o imposto do frete?
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogTitle className="pr-6 font-display text-xl font-medium tracking-tight">
          Quem paga o imposto do frete?
        </DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">
          O que muda com a Reforma Tributária, em poucas palavras.
        </DialogDescription>

        <ol className="mt-5 space-y-4">
          {PONTOS.map((p, i) => (
            <li key={p.titulo} className="grid grid-cols-[1.75rem_1fr] gap-2">
              <span className="tabular flex size-6 items-center justify-center rounded-full bg-trajetto/10 font-mono text-xs text-trajetto">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-foreground">{p.titulo}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{p.texto}</p>
              </div>
            </li>
          ))}
          <li className="grid grid-cols-[1.75rem_1fr] gap-2">
            <span className="tabular flex size-6 items-center justify-center rounded-full bg-rodovia/15 font-mono text-xs text-rodovia-500">
              {PONTOS.length + 1}
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                Em {ANO_PADRAO} o imposto pesa de verdade
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Em 2026 a CBS e o IBS só aparecem na nota e são compensados com PIS e Cofins. A
                partir de {ANO_PADRAO} a CBS passa a ser cobrada ({formatarPercentual(ano.cbs)}),
                e PIS e Cofins deixam de existir.
              </p>
            </div>
          </li>
        </ol>

        <p className="mt-5 rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
          Explicação simplificada. Cada caso depende do regime de quem emite a nota. Na dúvida,
          fale com seu contador.
        </p>

        <Button asChild variant="primary" size="md" className="mt-4 w-full">
          <Link href={href}>Calcular quanto sobra do frete</Link>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
