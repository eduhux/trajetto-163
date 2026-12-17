"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, TrafficCone, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { cn } from "@/lib/utils";
import { ContadorRodovias } from "@/features/rodovias/faixa-rodovias";

const LINKS = [
  { id: "corredor", label: "Onde atendemos" },
  { id: "como-funciona", label: "Como funciona" },
  { id: "recursos", label: "Recursos" },
  { id: "planos", label: "Planos" },
];

/** Seção da home que está no meio da tela agora (para acender o item do menu). */
function useSecaoAtual() {
  const [atual, setAtual] = useState<string | null>(null);

  useEffect(() => {
    const secoes = LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => !!el,
    );
    if (secoes.length === 0) return;

    const obs = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visivel) setAtual(visivel.target.id);
      },
      // Faixa no meio da tela: a seção que passa por ela é a "atual".
      { rootMargin: "-45% 0px -50% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    secoes.forEach((s) => obs.observe(s));

    // Voltou para o topo: nenhum item aceso.
    const noTopo = () => window.scrollY < 200 && setAtual(null);
    window.addEventListener("scroll", noTopo, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", noTopo);
    };
  }, []);

  return atual;
}

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [sobre, setSobre] = useState<string | null>(null);
  const { autenticado, cadastroCompleto } = useAuth();
  const logado = autenticado && cadastroCompleto;
  const atual = useSecaoAtual();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // O destaque fica no item sob o mouse; sem mouse, volta para a seção atual.
  const realce = sobre ?? atual;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300",
        scrolled ? "glass shadow-[0_8px_24px_-18px_rgba(31,36,33,0.45)]" : "bg-background",
      )}
    >
      <div
        className={cn(
          "container flex items-center justify-between gap-2 transition-[height] duration-300 md:gap-4",
          scrolled ? "h-14" : "h-16",
        )}
      >
        <div className="shrink-0 whitespace-nowrap">
          <Logo size="sm" />
        </div>

        {/* Menu em pílula, igual ao do painel */}
        <nav
          aria-label="Seções da página"
          onMouseLeave={() => setSobre(null)}
          className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border border-foreground/[0.08] bg-card/80 p-1 shadow-[0_1px_2px_rgba(31,36,33,0.05),0_6px_18px_-12px_rgba(31,36,33,0.35)] backdrop-blur md:flex"
        >
          {LINKS.map((l) => {
            const ativo = realce === l.id;
            const secaoAtual = atual === l.id;
            return (
              <Link
                key={l.id}
                href={`/#${l.id}`}
                onMouseEnter={() => setSobre(l.id)}
                aria-current={secaoAtual ? "location" : undefined}
                className={cn(
                  "relative flex h-9 items-center rounded-full px-4 text-sm transition-colors duration-200",
                  ativo ? "text-white" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {ativo && (
                  <motion.span
                    layoutId="menu-home"
                    className="absolute inset-0 rounded-full bg-carbon-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_14px_-6px_rgba(31,36,33,0.55)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{l.label}</span>
                {secaoAtual && (
                  <span
                    aria-hidden
                    className={cn(
                      "relative ml-2 size-1.5 rounded-full",
                      ativo ? "bg-[#4cc488]" : "bg-trajetto",
                    )}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/rodovias"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-600/25 bg-red-600/[0.07] px-3.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white"
          >
            <TrafficCone className="size-4" />
            Rodovias
            <ContadorRodovias />
          </Link>
          {logado ? (
            <Button asChild variant="primary" size="sm" className="rounded-full px-4">
              <Link href="/painel">
                Meu painel <ArrowRight />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full px-4">
                <Link href="/entrar">Entrar</Link>
              </Button>
              <Button asChild variant="primary" size="sm" className="rounded-full px-4">
                <Link href="/cadastro">
                  Criar conta <ArrowRight />
                </Link>
              </Button>
            </>
          )}
        </div>

        <Link
          href="/rodovias"
          aria-label="Rodovias interditadas"
          className="ml-auto inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-red-600/25 bg-red-600/[0.08] px-2.5 text-sm font-semibold text-red-700 md:hidden"
        >
          <TrafficCone className="size-4" />
          Rodovias
          <ContadorRodovias />
        </Link>
        <button
          className="inline-flex size-10 items-center justify-center rounded-full border border-foreground/[0.08] bg-card/80 text-foreground md:hidden"
          onClick={() => setAberto((v) => !v)}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={aberto}
        >
          {aberto ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Menu do celular: cartão que desce do topo */}
      <AnimatePresence>
        {aberto && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="container pb-4 md:hidden"
          >
            <div className="surface rounded-2xl p-2 shadow-[0_18px_40px_-20px_rgba(31,36,33,0.5)]">
              {LINKS.map((l) => (
                <Link
                  key={l.id}
                  href={`/#${l.id}`}
                  onClick={() => setAberto(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-[15px] transition-colors",
                    atual === l.id
                      ? "bg-carbon-900 text-white"
                      : "text-foreground hover:bg-secondary",
                  )}
                >
                  {l.label}
                  <ArrowRight
                    className={cn(
                      "size-4",
                      atual === l.id ? "text-[#4cc488]" : "text-muted-foreground",
                    )}
                  />
                </Link>
              ))}
              <Link
                href="/rodovias"
                onClick={() => setAberto(false)}
                className="mt-1 flex items-center gap-2.5 rounded-xl bg-red-600/[0.07] px-4 py-3 text-[15px] font-semibold text-red-700"
              >
                <TrafficCone className="size-4" />
                Rodovias interditadas
                <ContadorRodovias className="ml-auto" />
              </Link>
              <div className="mt-2 grid gap-2 border-t border-border p-2 pt-3">
                {logado ? (
                  <Button asChild variant="primary" size="md" className="rounded-full">
                    <Link href="/painel">
                      Meu painel <ArrowRight />
                    </Link>
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" size="md" className="rounded-full">
                      <Link href="/entrar">Entrar</Link>
                    </Button>
                    <Button asChild variant="primary" size="md" className="rounded-full">
                      <Link href="/cadastro">Criar conta</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
