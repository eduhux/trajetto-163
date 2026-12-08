"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Calculator, Route } from "lucide-react";
import { cn } from "@/lib/utils";

const ABAS = [
  { href: "/custo-viagem", rotulo: "Custo da viagem", icone: Route },
  { href: "/frete-liquido", rotulo: "Frete líquido", icone: Calculator },
];

/** Abas das calculadoras Premium, no mesmo estilo de pílula do menu. */
export function AbasCalculadoras() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Calculadoras"
      className="inline-flex items-center gap-0.5 rounded-full border border-foreground/[0.08] bg-card/80 p-1 shadow-[0_1px_2px_rgba(31,36,33,0.05)]"
    >
      {ABAS.map((a) => {
        const ativo = pathname.startsWith(a.href);
        return (
          <Link
            key={a.href}
            href={a.href}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "relative flex h-9 items-center gap-2 rounded-full px-4 text-sm transition-colors",
              ativo ? "text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {ativo && (
              <motion.span
                layoutId="aba-calculadora"
                className="absolute inset-0 rounded-full bg-carbon-900"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <a.icone className={cn("relative size-4", ativo && "text-[#4cc488]")} />
            <span className="relative">{a.rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}
