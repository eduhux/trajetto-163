"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellRing } from "lucide-react";
import { collection, doc, limit, onSnapshot, query, updateDoc, where, writeBatch, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { cn } from "@/lib/utils";

interface Aviso {
  id: string;
  titulo: string;
  corpo: string;
  href: string | null;
  lida: boolean;
  em: number;
}

function quando(ms: number) {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  return new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

/** Sino do cabeçalho: avisos de frete na rota, entrega e cadastro. */
export function CentralAvisos() {
  const { perfil } = useAuth();
  const router = useRouter();
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!perfil?.uid) return;
    const q = query(
      collection(db, COLLECTIONS.notificacoes),
      where("destinatarioUid", "==", perfil.uid),
      limit(40),
    );
    return onSnapshot(
      q,
      (s) =>
        setAvisos(
          s.docs
            .map((d) => {
              const x = d.data();
              return {
                id: d.id,
                titulo: x.titulo ?? "",
                corpo: x.corpo ?? "",
                href: x.href ?? null,
                lida: x.lida === true,
                em: x.criadoEm instanceof Timestamp ? x.criadoEm.toMillis() : Date.now(),
              };
            })
            .sort((a, b) => b.em - a.em)
            .slice(0, 20),
        ),
      () => setAvisos([]),
    );
  }, [perfil?.uid]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  const naoLidos = avisos.filter((a) => !a.lida).length;

  async function marcarTodas() {
    const b = writeBatch(db);
    avisos.filter((a) => !a.lida).forEach((a) => b.update(doc(db, COLLECTIONS.notificacoes, a.id), { lida: true }));
    await b.commit().catch(() => {});
  }

  function abrir(a: Aviso) {
    if (!a.lida) updateDoc(doc(db, COLLECTIONS.notificacoes, a.id), { lida: true }).catch(() => {});
    setAberto(false);
    if (a.href) router.push(a.href);
  }

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-label={naoLidos ? `${naoLidos} avisos novos` : "Avisos"}
        className={cn(
          "relative flex size-9 items-center justify-center rounded-full ring-1 transition-colors",
          aberto ? "bg-carbon-900 text-white ring-carbon-900" : "ring-border hover:ring-foreground/30",
        )}
      >
        {naoLidos ? <BellRing className="size-4" /> : <Bell className="size-4" />}
        {naoLidos > 0 && (
          <span className="tabular absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-[#e0a02a] px-1 font-mono text-[10px] font-semibold leading-4 text-carbon-900">
            {naoLidos > 9 ? "9+" : naoLidos}
          </span>
        )}
      </button>

      <AnimatePresence>
        {aberto && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-x-3 top-16 z-50 origin-top-right overflow-hidden rounded-2xl border border-foreground/[0.08] bg-card shadow-[0_24px_48px_-20px_rgba(22,26,23,0.45)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-[360px]"
          >
            <div className="flex items-center justify-between border-b border-foreground/[0.06] px-4 py-3">
              <p className="text-sm font-medium">Avisos</p>
              {naoLidos > 0 && (
                <button type="button" onClick={marcarTodas} className="text-xs text-muted-foreground hover:text-foreground">
                  Marcar todos como lidos
                </button>
              )}
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {avisos.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Nenhum aviso ainda.
                  {perfil?.tipoConta === "motorista" && " Salve suas rotas para saber na hora quando sair frete."}
                </p>
              ) : (
                avisos.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => abrir(a)}
                    className={cn(
                      "flex w-full gap-3 border-b border-foreground/[0.05] px-4 py-3 text-left transition-colors last:border-0 hover:bg-secondary/60",
                      !a.lida && "bg-trajetto/[0.04]",
                    )}
                  >
                    <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", a.lida ? "bg-transparent" : "bg-trajetto")} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-sm", !a.lida && "font-medium")}>{a.titulo}</span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{quando(a.em)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{a.corpo}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
            <Link
              href="/alertas"
              onClick={() => setAberto(false)}
              className="block border-t border-foreground/[0.06] px-4 py-3 text-center text-xs font-medium text-trajetto hover:bg-secondary/60"
            >
              {perfil?.tipoConta === "motorista" ? "Minhas rotas e avisos no celular" : "Avisos no celular"}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
