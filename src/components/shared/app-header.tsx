"use client";

import { CentralAvisos } from "@/features/alertas/central-avisos";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  TrafficCone,
  ChevronDown,
  LogOut,
  PlusCircle,
  Search,
  LayoutDashboard,
  Boxes,
  MessageSquare,
  PackageCheck,
  Shield,
  Calculator,
  type LucideIcon, Truck, Navigation } from "lucide-react";
import { motion } from "framer-motion";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { sair } from "@/features/auth/services/auth-service";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useTotalNaoLidas } from "@/features/chat/hooks/use-total-nao-lidas";
import { useUIStore } from "@/stores";
import { cn } from "@/lib/utils";
import { ContadorRodovias } from "@/features/rodovias/faixa-rodovias";

interface ItemMenu {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Outras páginas que acendem este item. */
  tambem?: string[];
  /** No computador, fica dentro do botão "Mais". */
  mais?: boolean;
}

export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const naoLidas = useUIStore((s) => s.totalNaoLidasChat);
  const { perfil } = useAuth();

  const ehMotorista = perfil?.tipoConta === "motorista";
  const NAV: ItemMenu[] = ehMotorista
    ? [
        { href: "/painel", label: "Painel", icon: LayoutDashboard },
        { href: "/fretes", label: "Buscar fretes", icon: Search },
        { href: "/viagens", label: "Viagens", icon: Truck },
        { href: "/rodovias", label: "Rodovias", icon: TrafficCone },
        { href: "/mensagens", label: "Mensagens", icon: MessageSquare },
        { href: "/disponivel", label: "Estou vazio", icon: Navigation, mais: true },
        { href: "/realizados", label: "Fretes realizados", icon: PackageCheck, mais: true },
        { href: "/custo-viagem", label: "Calculadoras", icon: Calculator, tambem: ["/frete-liquido"], mais: true },
      ]
    : [
        { href: "/painel", label: "Painel", icon: LayoutDashboard },
        { href: "/publicar", label: "Publicar frete", icon: PlusCircle },
        { href: "/fretes", label: "Buscar fretes", icon: Search },
        { href: "/meus-fretes", label: "Meus fretes", icon: Boxes },
        { href: "/mensagens", label: "Mensagens", icon: MessageSquare },
        { href: "/caminhoes", label: "Caminhões", icon: Truck, mais: true },
        { href: "/rodovias", label: "Rodovias", icon: TrafficCone, mais: true },
        { href: "/custo-viagem", label: "Calculadoras", icon: Calculator, tambem: ["/frete-liquido"], mais: true },
      ];

  if (perfil?.admin) {
    NAV.push({ href: "/admin", label: "Admin", icon: Shield, tambem: [], mais: true });
  }

  const estaEm = (n: ItemMenu) =>
    pathname === n.href ||
    pathname.startsWith(n.href + "/") ||
    (n.tambem ?? []).some((t) => pathname.startsWith(t));
  const principais = NAV.filter((n) => !n.mais);
  const extras = NAV.filter((n) => n.mais);
  const extraAtivo = extras.some(estaEm);

  // Menu "Mais": fecha ao trocar de página, clicar fora ou apertar Esc.
  const [maisAberto, setMaisAberto] = useState(false);
  const maisRef = useRef<HTMLDivElement>(null);
  useEffect(() => setMaisAberto(false), [pathname]);
  useEffect(() => {
    if (!maisAberto) return;
    const fora = (e: MouseEvent) => {
      if (!maisRef.current?.contains(e.target as Node)) setMaisAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMaisAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [maisAberto]);

  // No celular, centraliza o item ativo na faixa do menu.
  const menuMobileRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = menuMobileRef.current;
    const ativo = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !ativo) return;
    nav.scrollLeft = ativo.offsetLeft - (nav.clientWidth - ativo.offsetWidth) / 2;
  }, [pathname]);

  // Mantem o contador global de mensagens nao lidas atualizado.
  useTotalNaoLidas();

  async function deslogar() {
    await sair();
    router.replace("/");
  }

  function Badge({ escuro }: { escuro?: boolean }) {
    if (naoLidas <= 0) return null;
    return (
      <span
        className={cn(
          "flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold",
          escuro ? "bg-[#4cc488] text-carbon-900" : "bg-trajetto text-white",
        )}
      >
        {naoLidas > 9 ? "9+" : naoLidas}
      </span>
    );
  }


  return (
    <header className="glass sticky top-0 z-40">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-5">
          <div className="shrink-0 whitespace-nowrap">
            <Logo size="sm" />
          </div>
          <nav
            aria-label="Menu principal"
            className="hidden items-center gap-0.5 rounded-full border border-foreground/[0.08] bg-card/80 p-1 shadow-[0_1px_2px_rgba(31,36,33,0.05),0_6px_18px_-12px_rgba(31,36,33,0.35)] md:flex"
          >
            {principais.map((n) => {
              const ativo = estaEm(n);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  title={n.label}
                  aria-current={ativo ? "page" : undefined}
                  className={cn(
                    "group relative flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm transition-colors duration-200",
                    ativo
                      ? "text-white"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {ativo && (
                    <motion.span
                      layoutId="menu-ativo"
                      className="absolute inset-0 rounded-full bg-carbon-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_14px_-6px_rgba(31,36,33,0.55)]"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <n.icon
                    className={cn(
                      "relative size-4 transition-transform duration-200 group-hover:scale-110",
                      ativo && "text-[#4cc488]",
                    )}
                  />
                  <span className="relative hidden xl:inline">{n.label}</span>
                  {n.href === "/mensagens" && (
                    <span className="relative">
                      <Badge escuro={ativo} />
                    </span>
                  )}
                  {n.href === "/rodovias" && <ContadorRodovias className="relative" />}
                </Link>
              );
            })}
            {extras.length > 0 && (
              <div ref={maisRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMaisAberto((v) => !v)}
                  aria-expanded={maisAberto}
                  aria-haspopup="menu"
                  className={cn(
                    "group relative flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm transition-colors duration-200",
                    extraAtivo ? "text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {extraAtivo && (
                    <motion.span
                      layoutId="menu-ativo"
                      className="absolute inset-0 rounded-full bg-carbon-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_14px_-6px_rgba(31,36,33,0.55)]"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">Mais</span>
                  <ChevronDown
                    className={cn("relative size-3.5 transition-transform duration-200", maisAberto && "rotate-180")}
                  />
                </button>
                {maisAberto && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+10px)] z-50 w-56 rounded-2xl border border-foreground/[0.08] bg-card p-1.5 shadow-[0_1px_2px_rgba(31,36,33,0.06),0_16px_36px_-14px_rgba(31,36,33,0.35)]"
                  >
                    {extras.map((n) => {
                      const ativo = estaEm(n);
                      return (
                        <Link
                          key={n.href}
                          href={n.href}
                          role="menuitem"
                          aria-current={ativo ? "page" : undefined}
                          className={cn(
                            "flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors",
                            ativo ? "bg-carbon-900 text-white" : "text-foreground hover:bg-secondary",
                          )}
                        >
                          <n.icon className={cn("size-4", ativo ? "text-[#4cc488]" : "text-muted-foreground")} />
                          {n.label}
                          {n.href === "/rodovias" && <ContadorRodovias className="ml-auto" />}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <CentralAvisos />
          <Link
            href="/perfil"
            aria-label="Meu perfil"
            className={cn(
              "flex size-9 items-center justify-center overflow-hidden rounded-full ring-1 transition-colors",
              pathname.startsWith("/perfil")
                ? "ring-trajetto"
                : "ring-border hover:ring-foreground/30",
            )}
          >
            {perfil?.fotoPerfilUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={perfil.fotoPerfilUrl} alt="Meu perfil" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center bg-secondary text-sm font-medium text-foreground">
                {perfil?.nomeCompleto?.charAt(0).toUpperCase() ?? "?"}
              </span>
            )}
          </Link>
          <Button variant="outline" size="sm" onClick={deslogar} aria-label="Sair" title="Sair">
            <LogOut className="size-4" />
            <span className="hidden xl:inline">Sair</span>
          </Button>
        </div>
      </div>

      {/* Navegação mobile */}
      <nav
        ref={menuMobileRef}
        aria-label="Menu principal"
        className="relative flex items-center gap-1 overflow-x-auto border-t border-border px-3 py-2 [scrollbar-width:none] md:hidden"
      >
        {NAV.map((n) => {
          const ativo =
                pathname === n.href ||
                pathname.startsWith(n.href + "/") ||
                (n.tambem ?? []).some((t) => pathname.startsWith(t));
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={ativo ? "page" : undefined}
              className={cn(
                "relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs transition-colors",
                ativo ? "text-white" : "text-muted-foreground",
              )}
            >
              {ativo && (
                <motion.span
                  layoutId="menu-ativo-mobile"
                  className="absolute inset-0 rounded-full bg-carbon-900"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <n.icon className={cn("relative size-3.5", ativo && "text-[#4cc488]")} />
              <span className="relative">{n.label}</span>
              {n.href === "/mensagens" && (
                <span className="relative">
                  <Badge escuro={ativo} />
                </span>
              )}
              {n.href === "/rodovias" && <ContadorRodovias className="relative" />}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
