"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

interface Numero {
  rotulo: string;
  valor: number;
  sufixo?: string;
  texto: string;
}

// So numeros reais do produto: nada de "milhares de usuarios".
const NUMEROS: Numero[] = [
  {
    rotulo: "Municípios atendidos",
    valor: 5570,
    texto: "Todas as cidades dos 26 estados e do Distrito Federal, da capital ao interior.",
  },
  {
    rotulo: "Comissão sobre o frete",
    valor: 0,
    sufixo: "%",
    texto: "O valor combinado fica inteiro com quem transporta.",
  },
  {
    rotulo: "Reais para publicar frete",
    valor: 0,
    texto: "Publicar é grátis e sem limite de fretes, sem cadastrar cartão.",
  },
  {
    rotulo: "Estados atendidos",
    valor: 27,
    texto: "Do Norte ao Sul, pelas BRs que você já roda: 163, 116, 101, 364 e outras.",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

/** Numero que sobe de zero ate o valor quando aparece na tela. */
function Contador({ valor, ativo }: { valor: number; ativo: boolean }) {
  const [atual, setAtual] = useState(0);
  const reduzido = usePrefersReducedMotion();

  useEffect(() => {
    if (!ativo) return;
    if (reduzido || valor === 0) {
      setAtual(valor);
      return;
    }
    const controle = animate(0, valor, {
      duration: valor > 100 ? 1.6 : 0.9,
      ease: EASE,
      onUpdate: (v) => setAtual(Math.round(v)),
    });
    return () => controle.stop();
  }, [ativo, valor, reduzido]);

  return <>{atual.toLocaleString("pt-BR")}</>;
}

/** Secao de numeros: cartoes em degraus, o escolhido fica escuro. */
export function Numeros() {
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { once: true, margin: "-15% 0px" });
  const [ativo, setAtivo] = useState(0);

  return (
    <section id="numeros" className="py-20 md:py-28">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="font-mono text-xs text-muted-foreground">(Em números)</p>
          <h2 className="mt-4 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-6xl">
            Tecnologia que aproxima
            <span className="block font-serif text-[1.08em] font-normal italic tracking-normal">
              quem tem carga de quem roda.
            </span>
          </h2>
          <p className="mx-auto mt-6 max-w-lg leading-relaxed text-muted-foreground">
            O Trajjeto 163 liga embarcadores e motoristas de carga pesada no Brasil inteiro. A
            negociação é direta, pelo WhatsApp ou pelo chat, sem atravessador.
          </p>
        </motion.div>

        <div
          ref={ref}
          className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-14 lg:grid-cols-4 lg:items-start lg:gap-5"
        >
          {NUMEROS.map((n, i) => {
            const escuro = ativo === i;
            return (
              <motion.button
                key={n.rotulo}
                type="button"
                onMouseEnter={() => setAtivo(i)}
                onFocus={() => setAtivo(i)}
                onClick={() => setAtivo(i)}
                initial={{ opacity: 0, y: 28 }}
                animate={visivel ? { opacity: 1, y: 0 } : undefined}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.1, ease: EASE }}
                aria-pressed={escuro}
                className={cn(
                  "group flex min-h-[13rem] flex-col rounded-2xl p-4 text-left transition-colors duration-300 sm:min-h-[15rem] sm:p-6 lg:min-h-[17rem]",
                  // Degraus: o 2o e o 4o descem um pouco, como na referencia.
                  i % 2 === 1 && "lg:mt-10",
                  escuro
                    ? "bg-carbon-900 text-white shadow-[0_18px_40px_-18px_rgba(22,26,23,0.55)]"
                    : "bg-card text-foreground ring-1 ring-inset ring-foreground/[0.07] hover:ring-foreground/15",
                )}
              >
                <span className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                  <span className={cn("font-medium", escuro ? "text-white" : "text-foreground")}>
                    {n.rotulo}
                  </span>
                  <span
                    className={cn(
                      "tabular font-mono text-xs",
                      escuro ? "text-white/50" : "text-muted-foreground",
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>

                <span className="mt-auto pt-6 sm:pt-10">
                  <span className="tabular flex items-start font-display text-6xl font-medium leading-none tracking-[-0.04em] sm:text-[5.5rem] md:text-8xl">
                    <Contador valor={n.valor} ativo={visivel} />
                    {n.sufixo && (
                      <span className="ml-1 mt-2 text-2xl tracking-normal sm:mt-3 md:text-4xl">{n.sufixo}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "mt-3 block max-w-[16rem] text-xs leading-relaxed sm:mt-4 sm:text-sm",
                      escuro ? "text-white/70" : "text-muted-foreground",
                    )}
                  >
                    {n.texto}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
