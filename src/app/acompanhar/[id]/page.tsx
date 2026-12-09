import type { Metadata } from "next";
import Link from "next/link";
import { timingSafeEqual } from "crypto";
import { Check } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { getAdminDb } from "@/lib/firebase/admin";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { ETAPAS } from "@/lib/entregas/etapas";
import { paraMs } from "@/lib/assinaturas/vencimento";
import { cn } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acompanhar entrega",
  robots: { index: false, follow: false },
};

function igual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Página pública do link de acompanhamento. Só abre com o código certo. */
export default async function AcompanharPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t = "" } = await searchParams;
  const d =
    id.length < 64 && /^[A-Za-z0-9]+$/.test(id)
      ? await getAdminDb()
          .collection(COLLECTIONS.entregas)
          .doc(id)
          .get()
          .then((s) => s.data())
          .catch(() => undefined)
      : undefined;
  const valido = !!d && typeof d.token === "string" && !!t && igual(d.token, t);

  const etapas = ETAPAS.map((e) => ({ ...e, em: valido ? paraMs(d![e.id]) : null }));
  const atual = [...etapas].reverse().find((e) => e.em);
  const fmt = (ms: number) =>
    new Date(ms).toLocaleString("pt-BR", {
      timeZone: "America/Campo_Grande",
      day: "2-digit",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
          <Link href="/" aria-label="Trajjeto 163">
            <Logo />
          </Link>
          <Button asChild variant="outline" size="sm">
            <Link href="/cadastro">Conhecer o Trajjeto</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-2xl px-5 py-10 md:py-14">
        {!valido ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <h1 className="font-display text-2xl font-medium">Link inválido</h1>
            <p className="mt-2 text-muted-foreground">
              Este link de acompanhamento não existe ou foi digitado errado. Peça o link de novo a
              quem enviou a carga.
            </p>
          </div>
        ) : (
          <>
            <p className="font-mono text-xs text-trajetto">Acompanhamento da entrega</p>
            <h1 className="mt-3 font-display text-3xl font-medium tracking-tight md:text-4xl">{d!.rota}</h1>
            <p className="mt-2 text-muted-foreground">{d!.carga}</p>

            <div className="mt-6 rounded-2xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Situação agora</p>
              <p className="mt-1 font-display text-2xl font-medium">{atual ? atual.rotulo : "Aguardando coleta"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Motorista {d!.motoristaNome}
                {d!.placa ? ` · placa ${String(d!.placa).toUpperCase()}` : ""}
              </p>

              <ol className="mt-6 space-y-0">
                {etapas.map((e, i) => (
                  <li key={e.id} className="relative flex gap-3 pb-6 last:pb-0">
                    {i < etapas.length - 1 && (
                      <span
                        className={cn(
                          "absolute left-[11px] top-6 h-[calc(100%-1.25rem)] w-px",
                          e.em ? "bg-trajetto/50" : "bg-border",
                        )}
                      />
                    )}
                    <span
                      className={cn(
                        "relative flex size-6 shrink-0 items-center justify-center rounded-full border text-xs",
                        e.em ? "border-trajetto bg-trajetto text-white" : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {e.em ? <Check className="size-3.5" /> : i + 1}
                    </span>
                    <span>
                      <span className={cn("block", e.em ? "font-medium" : "text-muted-foreground")}>{e.rotulo}</span>
                      {e.em && <span className="block font-mono text-xs text-muted-foreground">{fmt(e.em)}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              As etapas são marcadas pelo motorista no Trajjeto 163. Atualize a página para ver a situação mais recente.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
