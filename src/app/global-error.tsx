"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Ultima linha de defesa: aparece so se o proprio layout do site quebrar.
 * Precisa ter html e body proprios e nao pode depender de outros componentes.
 */
export default function ErroGeral({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erro geral do site:", error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body className="bg-background text-foreground antialiased">
        <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12 text-center font-sans">
          <p className="font-display text-xl font-semibold text-trajetto">TRAJJETO 163</p>
          <h1 className="mt-8 font-display text-3xl font-medium tracking-tight">
            O site teve um problema
          </h1>
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
            Já registramos a falha. Tente carregar de novo em alguns segundos.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg bg-trajetto px-5 py-2.5 font-medium text-white hover:bg-trajetto-500"
            >
              Tentar de novo
            </button>
            <a
              href="/"
              className="rounded-lg border border-border px-5 py-2.5 font-medium hover:bg-secondary"
            >
              Voltar ao início
            </a>
          </div>
          {error.digest && (
            <p className="mt-10 text-xs text-muted-foreground">
              Código do erro: <span className="font-mono">{error.digest}</span>
            </p>
          )}
        </main>
      </body>
    </html>
  );
}
