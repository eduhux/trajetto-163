import { Reveal } from "@/components/shared/reveal";
import { MarcoKm } from "@/components/shared/marco-km";
import { MapPin, MessageSquare, ShieldCheck, Star, Zap, BarChart3 } from "lucide-react";

const RECURSOS = [
  {
    icone: MapPin,
    titulo: "Todas as cidades de SP e MS",
    desc: "São 724 municípios dos dois estados, de Campo Grande a Presidente Prudente, com foco em carreta.",
  },
  {
    icone: MessageSquare,
    titulo: "Negociação direto no chat",
    desc: "Valor, data de coleta e detalhes combinados na conversa, com anexo de foto e documento.",
  },
  {
    icone: ShieldCheck,
    titulo: "CNH e veículo no perfil",
    desc: "CNH, veículo e capacidade de carga no perfil. Você sabe com quem está fechando.",
  },
  {
    icone: Star,
    titulo: "Nota a cada frete entregue",
    desc: "Reputação construída frete a frete. Boas entregas viram nota e prioridade.",
  },
  {
    icone: Zap,
    titulo: "Anúncio em menos de um minuto",
    desc: "Anuncie uma carga em menos de um minuto e comece a receber contatos.",
  },
  {
    icone: BarChart3,
    titulo: "Visualizações e contatos por anúncio",
    desc: "Veja visualizações e contatos recebidos para entender o que funciona.",
  },
];

export function Recursos() {
  return (
    <section id="recursos" className="relative border-y border-foreground/[0.06] bg-secondary/50 py-20 md:py-28">
      <div className="container">
        <Reveal className="max-w-2xl">
          <MarcoKm km={41} rotulo="Recursos" />
          <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
            Feito para quem <em className="font-serif text-[1.08em] font-normal italic tracking-normal">vive a estrada</em> entre SP e MS
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {RECURSOS.map((r, i) => (
            <Reveal key={r.titulo} delay={(i % 3) * 0.08}>
              <div className="h-full border-t border-foreground/[0.08] pt-5">
                <r.icone className="size-[18px] text-muted-foreground" strokeWidth={1.5} />
                <h3 className="mt-4 text-base font-medium">{r.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {r.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
