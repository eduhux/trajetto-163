import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Conta excluída",
  robots: { index: false },
};

export default function ContaExcluidaPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12 text-center">
      <Logo size="md" />
      <h1 className="mt-10 font-display text-3xl font-medium tracking-tight">
        Sua conta foi excluída
      </h1>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
        Apagamos seus dados pessoais e encerramos seus fretes ativos. Se mudar de ideia, é só
        criar uma conta nova quando quiser.
      </p>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
        Dúvidas:{" "}
        <a href={`mailto:${LEGAL.email}`} className="text-trajetto underline-offset-4 hover:underline">
          {LEGAL.email}
        </a>
      </p>
      <Button asChild variant="primary" size="md" className="mt-8">
        <Link href="/">Voltar ao início</Link>
      </Button>
    </main>
  );
}
