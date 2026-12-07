import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { MarcoKm } from "@/components/shared/marco-km";

export function CtaFinal() {
  return (
    <section className="pb-20 md:pb-28">
      <div className="container">
        <Reveal className="surface flex flex-col gap-8 rounded-2xl p-8 md:flex-row md:items-end md:justify-between md:p-12">
          <div className="max-w-xl">
            <MarcoKm km={163} rotulo="Chegada" />
            <h2 className="mt-5 text-balance font-display text-3xl font-medium tracking-tight md:text-4xl">
              Seu próximo frete no corredor começa aqui
            </h2>
            <p className="mt-3 text-muted-foreground">
              Conta gratuita. Publique ou encontre uma carga pesada ainda hoje.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:shrink-0">
            <Button asChild variant="primary" size="lg">
              <Link href="/cadastro?tipo=cliente">Quero enviar uma carga</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/cadastro?tipo=motorista">Sou motorista</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
