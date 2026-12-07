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
 * Topo da home: foto da rodovia no fim de tarde ocupando a largura toda,
 * com o texto claro sobre o lado do sol.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden md:flex md:min-h-[88vh] md:items-center">
      {/* Foto da estrada */}
      <div className="absolute inset-0 -z-10 hidden md:block">
        <Image
          src="/estrada-ms.webp"
          alt="Carreta graneleira numa rodovia de Mato Grosso do Sul no fim da tarde"
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover object-[60%_55%]"
        />
        {/* Sombra quente a esquerda e embaixo, so o bastante para ler o texto */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#140c06]/70 via-[#140c06]/35 to-[#140c06]/0" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#140c06]/50 to-[#140c06]/0" />
      </div>

      <div className="container w-full pb-8 pt-28 md:pb-24 md:pt-36">
        <motion.div initial="hidden" animate="show" className="max-w-2xl">
          <motion.div variants={subir} custom={0} className="flex items-center gap-3 text-foreground/70 md:text-white/85">
            <SeloBR163 className="h-8" />
            <span className="text-sm">Corredor de cargas São Paulo ⇄ Mato Grosso do Sul</span>
          </motion.div>

          <motion.h1
            variants={subir}
            custom={1}
            className="mt-8 text-balance font-display text-[2.6rem] font-medium leading-[1.02] tracking-[-0.02em] text-foreground md:text-7xl md:text-white"
          >
            Carga pesada rodando entre{" "}
            <RotatingText
              texts={["todas as cidades", "qualquer rota", "capital e interior"]}
              mainClassName="text-trajetto md:text-rodovia-300"
            />{" "}
            de SP e MS
          </motion.h1>

          <motion.p
            variants={subir}
            custom={2}
            className="mt-6 max-w-lg text-lg leading-relaxed text-foreground/75 md:text-white/85"
          >
            Quem tem carga encontra quem roda de carreta, da capital ao interior,
            e combina o frete direto, sem atravessador no meio.
          </motion.p>

          <motion.div variants={subir} custom={3} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="primary" size="lg">
              <Link href="/cadastro?tipo=cliente">Quero enviar uma carga</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="group md:border-white/40 md:bg-white/10 md:text-white md:backdrop-blur-sm md:hover:bg-white/20 md:hover:text-white"
            >
              <Link href="/cadastro?tipo=motorista">
                Sou motorista
                <ArrowRight className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </motion.div>

          <motion.dl
            variants={subir}
            custom={4}
            className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-foreground/15 pt-6 md:border-white/25"
          >
            {NUMEROS.map((n) => (
              <div key={n.rotulo}>
                <dt className="tabular font-display text-3xl font-medium tracking-tight md:text-white">{n.valor}</dt>
                <dd className="mt-1 text-sm text-foreground/70 md:text-white/75">{n.rotulo}</dd>
              </div>
            ))}
          </motion.dl>

          {/* No celular a foto vem depois do texto, inteira */}
          <motion.div variants={subir} custom={5} className="relative mt-10 aspect-[16/10] overflow-hidden rounded-2xl md:hidden">
            <Image
              src="/estrada-ms.webp"
              alt="Carreta graneleira numa rodovia de Mato Grosso do Sul no fim da tarde"
              fill
              quality={90}
              sizes="100vw"
              className="object-cover object-[62%_center]"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
