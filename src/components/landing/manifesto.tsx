import Image from "next/image";
import { ArrowRight, Check, X } from "lucide-react";
import { Reveal } from "@/components/shared/reveal";

/** O que muda para quem tem carga e para quem roda: antes e no Trajjeto. */
const VIRADAS = [
  {
    antes: "A carga passa de mão em mão até chegar no motorista",
    agora: "Quem tem carga fala direto com quem roda, no chat",
  },
  {
    antes: "Comissão de agenciador descontada do frete",
    agora: "O valor combinado é todo de quem faz a viagem",
  },
  {
    antes: "Anúncio perdido no meio de grupo lotado",
    agora: "Busca por rota, cidade, valor e urgência",
  },
  {
    antes: "Fechar sem saber se o frete cobre a viagem",
    agora: "Custo da viagem, pedágio e piso da ANTT na tela",
  },
];

/**
 * Sobre o Trajjeto: foto da estrada de um lado e, do outro, o que muda
 * no frete do corredor, em pares de "antes" e "no Trajjeto".
 */
export function Manifesto() {
  return (
    <section className="faixa-grafite overflow-hidden py-20 md:py-28">
      <div className="container grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        {/* Foto */}
        <Reveal>
          <figure className="relative aspect-[4/5] overflow-hidden rounded-3xl sm:aspect-[16/11] lg:aspect-[4/5]">
            <Image
              src="/sobre-carreta.webp"
              alt="Carreta baú rodando na BR-163 ao entardecer"
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-carbon-950/80 via-carbon-950/10 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
              <p className="font-mono text-xs text-white/60">BR-163 · São Paulo ⇄ Mato Grosso do Sul</p>
              <p className="mt-2 max-w-sm font-display text-2xl font-medium leading-tight text-white sm:text-3xl">
                Feito para o corredor que move o agro e a indústria das duas pontas.
              </p>
            </figcaption>
          </figure>
        </Reveal>

        {/* Texto e comparação */}
        <div>
          <Reveal>
            <p className="font-mono text-xs text-[#4cc488]">Sobre o Trajjeto</p>
            <h2 className="mt-4 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] text-white md:text-5xl">
              O frete do corredor,{" "}
              <em className="font-serif text-[1.08em] font-normal italic tracking-normal text-[#4cc488]">
                sem ninguém no meio
              </em>
            </h2>
            <p className="mt-5 max-w-xl text-white/65">
              Quem tem carga publica, quem roda encontra e os dois combinam direto. O resto do
              trabalho, como calcular custo, imposto e piso, o site faz junto.
            </p>
          </Reveal>

          <ol className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {VIRADAS.map((v, i) => (
              <Reveal key={v.agora} delay={i * 0.06}>
                <li className="grid gap-2 py-5 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-5">
                  <p className="flex items-start gap-2.5 text-sm text-white/40">
                    <X className="mt-0.5 size-4 shrink-0 text-white/30" />
                    <span className="line-through decoration-white/20">{v.antes}</span>
                  </p>
                  <ArrowRight className="hidden size-4 text-white/25 sm:block" />
                  <p className="flex items-start gap-2.5 text-[15px] font-medium text-white">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#4cc488]" />
                    {v.agora}
                  </p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
