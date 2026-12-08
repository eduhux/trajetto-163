import { Reveal } from "@/components/shared/reveal";
import { Package, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarcoKm } from "@/components/shared/marco-km";

const CLIENTE = [
  "Crie sua conta e escolha um plano",
  "Publique o frete com origem, destino e detalhes da carga",
  "Receba contatos de motoristas interessados",
  "Converse pelo chat e feche o transporte",
  "Finalize e avalie o motorista",
];

const MOTORISTA = [
  "Crie sua conta e complete seu perfil profissional",
  "Busque cargas pesadas nas cidades que você já roda",
  "Entre em contato direto pelo chat",
  "Realize o transporte",
  "Receba sua avaliação e construa reputação",
];

function Trilha({
  titulo,
  icone,
  passos,
  acento,
}: {
  titulo: string;
  icone: React.ReactNode;
  passos: string[];
  acento: "lime" | "rodovia";
}) {
  const num = acento === "lime" ? "text-trajetto" : "text-muted-foreground";

  return (
    <div className="surface h-full rounded-2xl p-6">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-9 items-center justify-center rounded-lg border border-foreground/[0.08] bg-secondary text-muted-foreground">
          {icone}
        </span>
        <h3 className="text-base font-medium">{titulo}</h3>
      </div>

      <ol className="mt-6 space-y-4">
        {passos.map((p, i) => (
          <li key={p} className="flex gap-4">
            <span className={cn("tabular mt-0.5 w-6 shrink-0 font-mono text-sm", num)}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="text-sm leading-relaxed text-muted-foreground">{p}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ComoFunciona() {
  return (
    <section id="como-funciona" className="faixa-verde py-20 md:py-28">
      <div className="container">
        <Reveal className="max-w-2xl">
          <MarcoKm km={12} rotulo="Como funciona" />
          <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
            Quem tem carga e quem tem carreta, <em className="font-serif text-[1.08em] font-normal italic tracking-normal">no mesmo lugar</em>
          </h2>
          <p className="mt-4 text-muted-foreground">
            Sem leilão escondido e sem intermediário ditando preço. Cliente e
            motorista se encontram e combinam direto.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Reveal>
            <Trilha titulo="Para quem envia" icone={<Package className="size-5" />} passos={CLIENTE} acento="lime" />
          </Reveal>
          <Reveal delay={0.1}>
            <Trilha titulo="Para quem transporta" icone={<Truck className="size-5" />} passos={MOTORISTA} acento="rodovia" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
