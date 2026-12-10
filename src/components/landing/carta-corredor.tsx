import { Reveal } from "@/components/shared/reveal";
import { MarcoKm } from "@/components/shared/marco-km";
import { MapaCorredor } from "./mapa-corredor";

/** Secao do mapa real: o destaque visual da home */
export function CartaCorredor() {
  return (
    <section id="corredor" className="py-16 md:py-24">
      <div className="container">
        <Reveal className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-end">
          <div>
            <MarcoKm km={0} rotulo="Onde atendemos" />
            <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
              Os 5.570 municípios do Brasil, <em className="font-serif text-[1.08em] font-normal italic tracking-normal">ligados pelas rodovias que você já roda</em>
            </h2>
          </div>
          <p className="text-muted-foreground">
            Cada ponto é a sede de um município, na posição real. As linhas verdes são os
            principais eixos rodoviários do país.
          </p>
        </Reveal>

        <Reveal className="surface mx-auto mt-10 max-w-4xl overflow-hidden rounded-2xl p-2 md:p-3">
          <div className="overflow-hidden rounded-xl"><MapaCorredor /></div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-3 pb-2 pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-foreground/30" /> Sede de município
            </span>
            <span className="flex items-center gap-2">
              <span className="h-0.5 w-5 rounded bg-trajetto" /> Eixo rodoviário
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-rodovia-500 ring-2 ring-white" /> Carga em rota
            </span>
            <span className="ml-auto hidden font-mono sm:inline">Fonte: IBGE</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
