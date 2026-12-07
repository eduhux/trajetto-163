import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { SiteFooter } from "@/components/landing/site-footer";
import { LEGAL } from "@/config/legal";

/** Moldura das paginas de texto legal: cabecalho simples, texto e rodape. */
export function PaginaLegal({
  titulo,
  resumo,
  children,
}: {
  titulo: string;
  resumo: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="border-b border-border bg-background">
        <div className="container flex h-16 items-center justify-between">
          <Logo size="sm" />
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Voltar ao início
          </Link>
        </div>
      </header>

      <main className="container py-14 md:py-20">
        <article className="mx-auto max-w-2xl">
          <p className="text-sm text-muted-foreground">Atualizado em {LEGAL.atualizadoEm}</p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-tight md:text-5xl">
            {titulo}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{resumo}</p>

          <div className="mt-12 space-y-12">{children}</div>

          <div className="mt-16 rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-medium">Fale com a gente</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Dúvidas sobre este documento, pedidos sobre os seus dados ou reclamações:{" "}
              <a href={`mailto:${LEGAL.email}`} className="text-trajetto underline-offset-4 hover:underline">
                {LEGAL.email}
              </a>
              . Respondemos em até 15 dias.
            </p>
          </div>
        </article>
      </main>

      <SiteFooter />
    </>
  );
}

/** Uma secao numerada do texto legal. */
export function Secao({
  numero,
  titulo,
  children,
}: {
  numero: number;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section id={`secao-${numero}`}>
      <h2 className="flex items-baseline gap-3 font-display text-2xl font-medium tracking-tight">
        <span className="tabular font-mono text-sm text-muted-foreground">
          {String(numero).padStart(2, "0")}
        </span>
        {titulo}
      </h2>
      <div className="mt-4 space-y-4 leading-relaxed text-foreground/85 [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
