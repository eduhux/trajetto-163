"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

type Peca =
  | { tipo: "texto"; texto: string; serifa?: boolean }
  | { tipo: "foto"; src: string; alt: string };

// A frase e quebrada em palavras; cada uma acende conforme a pagina rola.
const FRASE: Peca[] = [
  { tipo: "texto", texto: "Repensando o frete" },
  { tipo: "foto", src: "/manifesto-carreta.webp", alt: "Carreta baú na rodovia" },
  { tipo: "texto", texto: "entre SP e MS,", serifa: true },
  { tipo: "texto", texto: "de quem tem carga a quem roda" },
  { tipo: "foto", src: "/manifesto-estrada.webp", alt: "Rodovia no pôr do sol" },
  { tipo: "texto", texto: "na BR-163:" },
  { tipo: "texto", texto: "direto,", serifa: true },
  { tipo: "texto", texto: "sem atravessador e sem comissão." },
];

type Token =
  | { tipo: "palavra"; texto: string; serifa: boolean }
  | { tipo: "foto"; src: string; alt: string };

const TOKENS: Token[] = FRASE.flatMap((p): Token[] =>
  p.tipo === "foto"
    ? [p]
    : p.texto.split(" ").map((t) => ({ tipo: "palavra", texto: t, serifa: !!p.serifa })),
);

function Pedaco({
  token,
  progresso,
  inicio,
  fim,
  reduzido,
}: {
  token: Token;
  progresso: MotionValue<number>;
  inicio: number;
  fim: number;
  reduzido: boolean;
}) {
  const opacidade = useTransform(progresso, [inicio, fim], [0.18, 1]);
  const estilo = reduzido ? undefined : { opacity: opacidade };

  if (token.tipo === "foto") {
    return (
      <motion.span
        style={estilo}
        className="relative mx-1 inline-block h-[0.78em] w-[1.6em] translate-y-[0.08em] overflow-hidden rounded-[0.18em] align-baseline"
      >
        <Image src={token.src} alt={token.alt} fill sizes="120px" className="object-cover" />
      </motion.span>
    );
  }
  return (
    <motion.span
      style={estilo}
      className={
        token.serifa
          ? "font-serif text-[1.08em] font-normal italic tracking-normal"
          : undefined
      }
    >
      {token.texto}{" "}
    </motion.span>
  );
}

/** Frase-manifesto que vai acendendo palavra por palavra durante a rolagem. */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduzido = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const total = TOKENS.length;

  return (
    <section className="faixa-grafite py-24 md:py-32">
      <div className="container">
        <p className="text-center font-mono text-xs text-muted-foreground">(Sobre o Trajjeto)</p>
        <p
          ref={ref}
          className="mx-auto mt-8 max-w-5xl text-balance text-center font-display text-4xl font-medium leading-[1.12] tracking-[-0.02em] md:text-6xl"
        >
          {TOKENS.map((t, i) => (
            <Pedaco
              key={i}
              token={t}
              progresso={scrollYProgress}
              inicio={i / total}
              fim={(i + 1) / total}
              reduzido={reduzido}
            />
          ))}
        </p>
      </div>
    </section>
  );
}
