import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { MarcoKm } from "@/components/shared/marco-km";

export function CtaFinal() {
  return (
    <section className="py-20 md:py-28">
      <div className="container">
        <Reveal className="surface grid overflow-hidden rounded-2xl md:grid-cols-2">
          <div className="flex flex-col justify-center p-8 md:p-12">
            <MarcoKm km={163} rotulo="Chegada" />
            <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
              Seu próximo frete no corredor <em className="font-serif text-[1.08em] font-normal italic tracking-normal">começa aqui</em>
            </h2>
            <p className="mt-3 text-muted-foreground">
              Conta gratuita. Publique ou encontre uma carga pesada ainda hoje.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="primary" size="lg">
                <Link href="/cadastro?tipo=cliente">Quero enviar uma carga</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/cadastro?tipo=motorista">Sou motorista</Link>
              </Button>
            </div>
          </div>
          <div className="relative min-h-64 md:min-h-full">
            <Image
              src="/estrada-ms-2.webp"
              alt="Rodovia de Mato Grosso do Sul seguindo até o horizonte no pôr do sol"
              fill
              quality={90}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-[40%_center]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
