import Link from "next/link";
import { Check, Crown, Truck, Zap, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { MarcoKm } from "@/components/shared/marco-km";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PLANOS } from "@/config/planos";
import { formatCurrencyBRL } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CartaoHolo } from "@/components/shared/cartao-holo";

interface PlanoCard {
  id: keyof typeof PLANOS;
  icone: LucideIcon;
  preco: string;
  periodo: string;
  resumo: string;
  destaque?: boolean;
  selo?: string;
  beneficios: string[];
  cta: string;
}

const CARDS: PlanoCard[] = [
  {
    id: "gratuito",
    icone: Truck,
    preco: formatCurrencyBRL(0),
    periodo: "para sempre",
    resumo: "Para começar a usar o corredor.",
    beneficios: [
      "Até 3 publicações por mês",
      "Buscar e visualizar fretes",
      "Alerta de frete na rota no celular",
      "Acompanhamento da entrega",
      "Chat básico",
    ],
    cta: "Começar grátis",
  },
  {
    id: "premium_mensal",
    icone: Zap,
    preco: formatCurrencyBRL(PLANOS.premium_mensal.precoCobrado),
    periodo: "por mês",
    resumo: "Para quem roda ou envia toda semana.",
    destaque: true,
    beneficios: [
      "Publicações ilimitadas",
      "Anúncios em destaque",
      "Selo Premium e prioridade na busca",
      "Custo da viagem com mapa e piso ANTT",
      "Quanto sobra em cada frete da busca",
      "Frete líquido com CBS e IBS",
      "Relatório e planilha para o contador",
      "Estatísticas avançadas",
      "Chat ilimitado",
      "Suporte prioritário",
    ],
    cta: "Assinar Premium",
  },
  {
    id: "premium_anual",
    icone: Crown,
    preco: formatCurrencyBRL(PLANOS.premium_anual.precoCobrado),
    periodo: "por ano",
    resumo: "Tudo do Premium, pagando menos.",
    selo: "58% mais barato",
    beneficios: [
      "Todos os benefícios do Premium",
      "Equivale a R$ 41,58/mês",
      "Sem reajuste durante o ano",
    ],
    cta: "Assinar anual",
  },
];

export function Planos() {
  return (
    <section id="planos" className="faixa-grafite py-20 md:py-28">
      <div className="container">
        <Reveal className="max-w-2xl">
          <MarcoKm km={87} rotulo="Planos" />
          <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
            Comece de graça e <em className="font-serif text-[1.08em] font-normal italic tracking-normal">assine quando o volume pedir</em>
          </h2>
        </Reveal>

        <div className="mt-12 grid items-start gap-4 lg:grid-cols-3">
          {CARDS.map((c, i) => {
            const Icone = c.icone;
            const Cartao = c.destaque ? CartaoHolo : "div";
            return (
              <Reveal key={c.id} delay={i * 0.08}>
                <Cartao
                  className={cn(
                    "surface relative flex h-full flex-col overflow-hidden rounded-2xl p-6",
                    c.destaque ? "" : "surface-hover",
                  )}
                >

                  <div className="relative flex items-center justify-between">
                    <span
                      className={cn(
                        "inline-flex size-9 items-center justify-center rounded-lg border border-foreground/[0.08] bg-secondary text-muted-foreground",
                      )}
                    >
                      <Icone className="size-5" />
                    </span>
                    {c.selo &&
                      (c.destaque ? (
                        <span className="selo-premium inline-flex rounded-md px-2 py-0.5 text-xs font-semibold">
                          {c.selo}
                        </span>
                      ) : (
                        <Badge variant="outline">{c.selo}</Badge>
                      ))}
                  </div>

                  <h3 className="mt-5 text-base font-medium">{PLANOS[c.id].rotulo}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.resumo}</p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        "tabular font-display text-4xl font-medium tracking-tight",
                      )}
                    >
                      {c.preco}
                    </span>
                    <span className="text-sm text-muted-foreground">/ {c.periodo}</span>
                  </div>

                  <Button
                    asChild
                    variant={c.destaque ? "premium" : "outline"}
                    size="md"
                    className="mt-6 w-full"
                  >
                    <Link href={`/cadastro?plano=${c.id}`}>{c.cta}</Link>
                  </Button>

                  <div className="my-6 h-px bg-foreground/[0.08]" />

                  <ul className="space-y-3">
                    {c.beneficios.map((b) => (
                      <li key={b} className="flex items-start gap-3 text-sm">
                        <Check
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            c.destaque ? "text-trajetto" : "text-muted-foreground",
                          )}
                          strokeWidth={1.75}
                        />
                        <span className="text-muted-foreground">{b}</span>
                      </li>
                    ))}
                  </ul>
                </Cartao>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
