"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { RotatingText } from "@/components/shared/rotating-text";
import { SeloBR163 } from "@/components/shared/marco-km";
import { Button } from "@/components/ui/button";

const EASE = [0.22, 1, 0.36, 1] as const;

const subir: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.06 * i, duration: 0.5, ease: EASE },
  }),
};

const NUMEROS = [
  { valor: "724", rotulo: "municípios atendidos" },
  { valor: "2", rotulo: "estados, ponta a ponta" },
  { valor: "0%", rotulo: "de comissão por frete" },
];

/**
 * Topo da home: foto real de estrada ocupando a largura toda, com o titulo
 * no ceu limpo do lado esquerdo.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Foto da estrada */}
      <div className="absolute inset-0 -z-10 hidden md:block">
        <Image
          src="/estrada-ms.webp"
          alt="Carreta rodando numa rodovia de Mato Grosso do Sul pela manhã"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_60%]"
        />
        {/* Leve veu de papel a esquerda e embaixo para o texto ficar legivel */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/70 to-background/0 md:via-background/45" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-background/0" />
      </div>

      <div className="container pb-8 pt-28 md:pb-24 md:pt-40">
        <motion.div initial="hidden" animate="show" className="max-w-2xl">
          <motion.div variants={subir} custom={0} className="flex items-center gap-3 text-foreground/70">
            <SeloBR163 className="h-8" />
            <span className="text-sm">Corredor de cargas São Paulo ⇄ Mato Grosso do Sul</span>
          </motion.div>

          <motion.h1
            variants={subir}
            custom={1}
            className="mt-8 text-balance font-display text-[2.6rem] font-medium leading-[1.02] tracking-[-0.02em] text-foreground md:text-7xl"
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
            className="mt-6 max-w-lg text-lg leading-relaxed text-foreground/75"
          >
            Quem tem carga encontra quem roda de carreta, da capital ao interior,
            e combina o frete direto, sem atravessador no meio.
          </motion.p>

          <motion.div variants={subir} custom={3} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="primary" size="lg">
              <Link href="/cadastro?tipo=cliente">Quero enviar uma carga</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="group bg-card/80 backdrop-blur-sm">
              <Link href="/cadastro?tipo=motorista">
                Sou motorista
                <ArrowRight className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </motion.div>

          <motion.dl
            variants={subir}
            custom={4}
            className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-foreground/15 pt-6"
          >
            {NUMEROS.map((n) => (
              <div key={n.rotulo}>
                <dt className="tabular font-display text-3xl font-medium tracking-tight">{n.valor}</dt>
                <dd className="mt-1 text-sm text-foreground/70">{n.rotulo}</dd>
              </div>
            ))}
          </motion.dl>

          {/* No celular a foto vem depois do texto, inteira */}
          <motion.div variants={subir} custom={5} className="relative mt-10 aspect-[16/10] overflow-hidden rounded-2xl md:hidden">
            <Image
              src="/estrada-ms.webp"
              alt="Carreta rodando numa rodovia de Mato Grosso do Sul pela manhã"
              fill
              sizes="100vw"
              className="object-cover object-[70%_center]"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
