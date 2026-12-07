"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { RotatingText } from "@/components/shared/rotating-text";
import { SeloBR163 } from "@/components/shared/marco-km";
import { Button } from "@/components/ui/button";
import { Corridor } from "./corridor";

const EASE = [0.22, 1, 0.36, 1] as const;

const subir: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.05 * i, duration: 0.45, ease: EASE },
  }),
};

const NUMEROS = [
  { valor: "724", rotulo: "municípios atendidos" },
  { valor: "2", rotulo: "estados, ponta a ponta" },
  { valor: "0%", rotulo: "de comissão por frete" },
];

/** Marcas de canto, como o esquadro de uma carta rodoviaria */
function Esquadro() {
  const base = "pointer-events-none absolute size-3 border-white/25";
  return (
    <>
      <span className={`${base} left-3 top-3 border-l border-t`} />
      <span className={`${base} right-3 top-3 border-r border-t`} />
      <span className={`${base} bottom-3 left-3 border-b border-l`} />
      <span className={`${base} bottom-3 right-3 border-b border-r`} />
    </>
  );
}

export function Hero() {
  return (
    <section className="relative pb-4 pt-28 md:pb-12 md:pt-36">
      <div className="container">
        <motion.div
          initial="hidden"
          animate="show"
          className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
        >
          <div className="max-w-3xl">
            <motion.div variants={subir} custom={0} className="flex items-center gap-3 text-muted-foreground">
              <SeloBR163 className="h-8" />
              <span className="text-sm">Corredor de cargas São Paulo ⇄ Mato Grosso do Sul</span>
            </motion.div>

            <motion.h1
              variants={subir}
              custom={1}
              className="mt-8 text-balance font-display text-[2.5rem] font-medium leading-[1.04] tracking-[-0.03em] md:text-7xl"
            >
              Carga pesada rodando entre{" "}
              <RotatingText
                texts={["todas as cidades", "qualquer rota", "capital e interior"]}
                mainClassName="text-trajetto"
              />{" "}
              de SP e MS
            </motion.h1>

            <motion.p
              variants={subir}
              custom={2}
              className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground"
            >
              Quem tem carga encontra quem roda de carreta, da capital ao interior,
              e combina o frete direto, sem atravessador no meio.
            </motion.p>

            <motion.div variants={subir} custom={3} className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="primary" size="lg">
                <Link href="/cadastro?tipo=cliente">Quero enviar uma carga</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="group">
                <Link href="/cadastro?tipo=motorista">
                  Sou motorista
                  <ArrowRight className="transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </motion.div>
          </div>

          {/* Quadro de numeros, discreto ao lado */}
          <motion.dl
            variants={subir}
            custom={4}
            className="grid grid-cols-3 gap-6 border-t border-white/[0.08] pt-6 lg:grid-cols-1 lg:gap-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
          >
            {NUMEROS.map((n) => (
              <div key={n.rotulo}>
                <dt className="tabular font-display text-3xl font-medium tracking-tight">{n.valor}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{n.rotulo}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        {/* O destaque da pagina: a carta do corredor */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
          className="mt-16"
        >
          <div className="surface relative overflow-hidden rounded-2xl px-4 pb-4 pt-5 md:px-8 md:pb-8 md:pt-7">
            <Esquadro />
            <div className="mb-4 flex items-center justify-between font-mono text-xs text-muted-foreground">
              <span>Carta do corredor BR-163</span>
              <span className="hidden sm:inline">MS a oeste, SP a leste</span>
            </div>
            <Corridor />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
