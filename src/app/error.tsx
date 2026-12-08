"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { LEGAL } from "@/config/legal";

/** Tela mostrada quando uma pagina quebra, no lugar do erro cru do Next.js. */
export default function Erro({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erro na página:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-5 py-12 text-center">
      <Logo size="md" />

      <h1 className="mt-10 font-display text-3xl font-medium tracking-tight">
        Algo deu errado nesta página
      </h1>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
        Pode ter sido uma falha de conexão. Tente de novo. Se continuar, volte ao início e
        abra a página outra vez.
      </p>

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <Button variant="primary" size="md" onClick={reset}>
          <RotateCcw className="size-4" /> Tentar de novo
        </Button>
        <Button asChild variant="outline" size="md">
          <Link href="/">
            <Home className="size-4" /> Voltar ao início
          </Link>
        </Button>
      </div>

      <p className="mt-10 max-w-md text-xs leading-relaxed text-muted-foreground">
        Se o problema persistir, escreva para{" "}
        <a href={`mailto:${LEGAL.email}`} className="text-trajetto underline-offset-4 hover:underline">
          {LEGAL.email}
        </a>
        {error.digest ? (
          <>
            {" "}e informe o código <span className="tabular font-mono">{error.digest}</span>.
          </>
        ) : (
          "."
        )}
      </p>
    </main>
  );
}
