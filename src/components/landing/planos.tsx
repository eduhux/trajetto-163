import Link from "next/link";
import { Building2, Check, Truck, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { MarcoKm } from "@/components/shared/marco-km";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BENEFICIOS_GRATIS, BENEFICIOS_PRO, IMPULSO, PRECOS } from "@/config/planos";
import { formatCurrencyBRL } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CartaoHolo } from "@/components/shared/cartao-holo";

interface PlanoCard {
  id: string;
  titulo: string;
  icone: LucideIcon;
  preco: string;
  periodo: string;
  anual?: string;
  resumo: string;
  destaque?: boolean;
  selo?: string;
  beneficios: string[];
  cta: string;
}

const CARDS: PlanoCard[] = [
  {
    id: "gratuito",
    titulo: "Gratuito",
    icone: Check,
    preco: formatCurrencyBRL(0),
    periodo: "para sempre",
    resumo: "O Trajjeto inteiro, para motorista e empresa.",
    beneficios: BENEFICIOS_GRATIS,
    cta: "Começar grátis",
  },
  {
    id: "motorista",
    titulo: "Motorista Pro",
    icone: Truck,
    preco: formatCurrencyBRL(PRECOS.motorista.mensal),
    periodo: "por mês",
    anual: `ou ${formatCurrencyBRL(PRECOS.motorista.anual)} por ano, com 2 meses grátis`,
    resumo: "Para pegar o frete bom antes dos outros.",
    destaque: true,
    selo: "Para motoristas",
    beneficios: BENEFICIOS_PRO.motorista,
    cta: "Quero ser Motorista Pro",
  },
  {
    id: "empresa",
    titulo: "Empresa Pro",
    icone: Building2,
    preco: formatCurrencyBRL(PRECOS.cliente.mensal),
    periodo: "por mês",
    anual: `ou ${formatCurrencyBRL(PRECOS.cliente.anual)} por ano, com 2 meses grátis`,
    resumo: "Para quem precisa de motorista rápido.",
    selo: "Para empresas",
    beneficios: [
      ...BENEFICIOS_PRO.cliente,
      `Sem assinar? Impulsione um frete por ${formatCurrencyBRL(IMPULSO.preco)} no cartão ou boleto`,
    ],
    cta: "Quero ser Empresa Pro",
  },
];

export function Planos() {
  return (
    <section id="planos" className="faixa-grafite py-20 md:py-28">
      <div className="container">
        <Reveal className="max-w-2xl">
          <MarcoKm km={87} rotulo="Planos" />
          <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
            Grátis para usar. <em className="font-serif text-[1.08em] font-normal italic tracking-normal">Pro para sair na frente</em>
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

                  <h3 className="mt-5 text-base font-medium">{c.titulo}</h3>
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
                  {c.anual && <p className="mt-1 text-xs text-muted-foreground">{c.anual}</p>}

                  <Button
                    asChild
                    variant={c.destaque ? "premium" : "outline"}
                    size="md"
                    className="mt-6 w-full"
                  >
                    <Link href={c.id === "gratuito" ? "/cadastro" : `/cadastro?tipo=${c.id === "motorista" ? "motorista" : "cliente"}`}>{c.cta}</Link>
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
