import type { ReactNode } from "react";
import {
  BadgeCheck,
  Calendar,
  Check,
  FileSpreadsheet,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  Weight,
} from "lucide-react";
import { Reveal } from "@/components/shared/reveal";
import { MarcoKm } from "@/components/shared/marco-km";
import { cn } from "@/lib/utils";

type Plano = "gratis" | "premium";
type Publico = "Cliente" | "Motorista";

/** Cartão da vitrine: miniatura real da tela em cima, texto embaixo. */
function Recurso({
  titulo,
  desc,
  plano,
  publico,
  className,
  children,
}: {
  titulo: string;
  desc: string;
  plano: Plano;
  publico: Publico[];
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={cn(
        "surface flex h-full flex-col overflow-hidden rounded-3xl",
        plano === "premium" && "premium-borda",
        className,
      )}
    >
      <div className="relative flex min-h-[200px] flex-1 items-center justify-center overflow-hidden bg-secondary/70 p-5 sm:p-6">
        {children}
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {plano === "premium" ? (
            <span className="selo-premium inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
              <Sparkles className="size-3" /> Premium
            </span>
          ) : (
            <span className="rounded-md bg-trajetto/10 px-1.5 py-0.5 text-[11px] font-semibold text-trajetto">
              Grátis
            </span>
          )}
          {publico.map((p) => (
            <span key={p} className="rounded-md border border-foreground/10 px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {p}
            </span>
          ))}
        </div>
        <h3 className="mt-3 font-display text-xl font-medium tracking-tight">{titulo}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{desc}</p>
      </div>
    </article>
  );
}

/* ---------- Miniaturas das telas ---------- */

function MiniCustoViagem() {
  return (
    <div className="grid w-full max-w-[560px] gap-3 sm:grid-cols-[1.3fr_1fr]">
      {/* Mapa desenhado */}
      <div className="relative h-44 overflow-hidden rounded-2xl bg-[#ecebe6] sm:h-full">
        <svg viewBox="0 0 300 200" className="absolute inset-0 size-full" aria-hidden>
          <path d="M20 160 C 70 150, 90 120, 130 112 S 200 70, 280 40" fill="none" stroke="#1f2421" strokeOpacity="0.15" strokeWidth="9" strokeLinecap="round" />
          <path d="M20 160 C 70 150, 90 120, 130 112 S 200 70, 280 40" fill="none" stroke="#0b6b3a" strokeWidth="4" strokeLinecap="round" />
          {[
            [70, 146],
            [118, 115],
            [168, 96],
            [214, 70],
            [252, 52],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="5" fill="#e8a317" stroke="#fff" strokeWidth="2" />
          ))}
          <circle cx="20" cy="160" r="7" fill="#0b6b3a" stroke="#fff" strokeWidth="3" />
          <circle cx="280" cy="40" r="7" fill="#fff" stroke="#1f2421" strokeWidth="3" />
        </svg>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-carbon-900 px-2.5 py-1 font-mono text-[11px] text-white">930 km</span>
          <span className="rounded-full bg-rodovia-300 px-2.5 py-1 text-[11px] font-medium text-[#3b2800]">14 pedágios</span>
        </div>
      </div>
      {/* Contas */}
      <div className="rounded-2xl bg-carbon-900 p-4 text-white">
        <p className="font-mono text-[11px] text-white/55">Custo da viagem</p>
        <p className="tabular font-display text-2xl font-medium text-[#4cc488]">R$ 3.531,88</p>
        <dl className="mt-3 space-y-1.5 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-white/55">Diesel · 358 L</dt>
            <dd className="tabular font-mono">R$ 2.621,88</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-white/55">Pedágios · 14</dt>
            <dd className="tabular font-mono">R$ 910,00</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-white/15 pt-1.5">
            <dt className="text-white/55">Piso ANTT</dt>
            <dd className="tabular font-mono">R$ 7.007,97</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function MiniFreteLiquido() {
  return (
    <div className="w-full max-w-[300px] rounded-2xl bg-carbon-900 p-4 text-white shadow-[0_18px_40px_-24px_rgba(22,26,23,0.8)]">
      <p className="font-mono text-[11px] text-white/55">Frete de R$ 5.000 em 2027</p>
      <p className="mt-1 text-xs text-white/55">Sobra para você</p>
      <p className="tabular font-display text-3xl font-medium text-[#4cc488]">R$ 4.492,36</p>
      <dl className="mt-3 space-y-1.5 text-xs">
        <div className="flex justify-between">
          <dt className="text-white/55">CBS (11,2%)</dt>
          <dd className="tabular font-mono">R$ 503,14</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-white/55">IBS (0,1%)</dt>
          <dd className="tabular font-mono">R$ 4,50</dd>
        </div>
      </dl>
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-white/70">
        <BadgeCheck className="size-3.5 text-[#4cc488]" /> Conferido na calculadora da Receita
      </p>
    </div>
  );
}

function MiniBusca() {
  return (
    <div className="w-full max-w-[320px] space-y-2.5">
      <div className="flex items-center gap-2 rounded-full border border-input bg-card px-3.5 py-2 text-xs text-muted-foreground">
        <Search className="size-3.5" /> soja, paletes, Dourados...
      </div>
      <div className="flex flex-wrap gap-1.5">
        {["De SP", "Para MS", "Urgente"].map((c) => (
          <span key={c} className="rounded-full bg-carbon-900 px-2.5 py-1 text-[11px] text-white">
            {c}
          </span>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-foreground/10 bg-card">
        <div className="bg-carbon-900 px-3 py-1.5 font-mono text-[10px] text-white/60">Ordem QQYNFF</div>
        <div className="flex items-start justify-between gap-2 p-3">
          <div className="text-[13px] font-medium leading-tight">
            Cajamar <span className="font-mono text-[10px] text-muted-foreground">SP</span>
            <br />
            Campo Grande <span className="font-mono text-[10px] text-muted-foreground">MS</span>
          </div>
          <span className="tabular font-display text-base font-medium text-trajetto">R$ 6.300</span>
        </div>
        <div className="flex gap-1.5 px-3 pb-3">
          <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
            <Weight className="size-2.5" /> 24.000 kg
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
            <Calendar className="size-2.5" /> 18/12
          </span>
        </div>
      </div>
    </div>
  );
}

function MiniChat() {
  return (
    <div className="w-full max-w-[290px] space-y-2">
      <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-foreground/10 bg-card px-3 py-2 text-xs">
        Boa tarde! Consigo carregar dia 18 cedo em Cajamar.
      </div>
      <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-trajetto px-3 py-2 text-xs text-white">
        Fechado. Descarga com hora marcada em Campo Grande.
      </div>
      <div className="max-w-[60%] rounded-2xl rounded-bl-md border border-foreground/10 bg-card px-3 py-2 text-xs">
        Pode mandar a nota por aqui.
      </div>
    </div>
  );
}

function MiniReputacao() {
  return (
    <div className="w-full max-w-[270px] rounded-2xl border border-foreground/10 bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-carbon-900 font-medium text-white">J</span>
        <div>
          <p className="flex items-center gap-1 text-sm font-medium">
            João Figueira <BadgeCheck className="size-4 text-trajetto" />
          </p>
          <p className="text-[11px] text-muted-foreground">Carreta 5 eixos · Campo Grande/MS</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} className="size-4 fill-rodovia-400 text-rodovia-400" />
        ))}
        <span className="tabular ml-1 font-mono text-sm">4,9</span>
        <span className="text-[11px] text-muted-foreground">· 37 fretes</span>
      </div>
    </div>
  );
}

function MiniRelatorio() {
  const linhas = [
    ["12/06", "R$ 6.300,00", "R$ 56,14"],
    ["03/02", "R$ 5.000,00", "R$ 503,14"],
    ["18/03", "R$ 6.300,00", "R$ 633,96"],
  ];
  return (
    <div className="w-full max-w-[300px] overflow-hidden rounded-2xl border border-foreground/10 bg-card">
      <div className="flex items-center justify-between bg-carbon-900 px-3 py-2 text-white">
        <span className="text-[11px] font-medium text-[#4cc488]">TRAJJETO 163</span>
        <span className="flex items-center gap-1 text-[10px] text-white/60">
          <FileSpreadsheet className="size-3" /> PDF e planilha
        </span>
      </div>
      <table className="w-full text-[11px]">
        <thead className="bg-secondary text-muted-foreground">
          <tr>
            <th className="px-3 py-1.5 text-left font-normal">Coleta</th>
            <th className="px-3 py-1.5 text-right font-normal">Valor</th>
            <th className="px-3 py-1.5 text-right font-normal">CBS</th>
          </tr>
        </thead>
        <tbody className="tabular font-mono">
          {linhas.map((l) => (
            <tr key={l[0]} className="border-t border-foreground/[0.06]">
              <td className="px-3 py-1.5">{l[0]}</td>
              <td className="px-3 py-1.5 text-right">{l[1]}</td>
              <td className="px-3 py-1.5 text-right">{l[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MiniDestaque() {
  return (
    <div className="premium-borda premium-brilho w-full max-w-[260px] overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between bg-carbon-900 px-3 py-1.5">
        <span className="font-mono text-[10px] text-white/60">Ordem FZ0BTV</span>
        <span className="selo-premium inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold">
          <Sparkles className="size-2.5" /> Destaque
        </span>
      </div>
      <div className="flex items-center justify-between p-3">
        <span className="text-[13px] font-medium">Primeiro na busca</span>
        <span className="tabular font-display text-base font-medium text-trajetto">R$ 6.300</span>
      </div>
    </div>
  );
}

function MiniPublicar() {
  return (
    <div className="w-full max-w-[280px] space-y-2 rounded-2xl border border-foreground/10 bg-card p-4">
      {[
        ["Origem", "Cajamar · SP"],
        ["Destino", "Campo Grande · MS"],
        ["Valor", "R$ 6.300"],
      ].map(([r, v]) => (
        <div key={r} className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2 text-xs">
          <span className="text-muted-foreground">{r}</span>
          <span className="font-medium">{v}</span>
        </div>
      ))}
      <div className="flex items-center justify-center gap-1.5 rounded-lg bg-trajetto py-2 text-xs font-semibold text-white">
        <Check className="size-3.5" /> Publicado em 40 segundos
      </div>
    </div>
  );
}

export function Recursos() {
  return (
    <section
      id="recursos"
      className="relative border-y border-foreground/[0.06] bg-secondary/50 py-20 md:py-28"
    >
      <div className="container">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal className="max-w-2xl">
            <MarcoKm km={41} rotulo="Recursos" />
            <h2 className="mt-5 text-balance font-display text-4xl font-medium leading-[1.05] tracking-[-0.02em] md:text-5xl">
              Tudo o que o frete pede,{" "}
              <em className="font-serif text-[1.08em] font-normal italic tracking-normal">
                num lugar só
              </em>
            </h2>
            <p className="mt-4 max-w-xl text-muted-foreground">
              Do anúncio ao acerto com o contador. O essencial é grátis; as ferramentas de conta
              ficam no Premium.
            </p>
          </Reveal>
          <Reveal className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-md bg-trajetto/10 px-2 py-1 font-semibold text-trajetto">Grátis</span>
            <span className="text-muted-foreground">para começar</span>
            <span className="selo-premium ml-2 rounded-md px-2 py-1 font-semibold">Premium</span>
            <span className="text-muted-foreground">para ganhar mais por viagem</span>
          </Reveal>
        </div>

        {/* Vitrine em mosaico: as telas de verdade, em miniatura */}
        <div className="mt-12 grid gap-4 md:grid-cols-6">
          <Reveal className="md:col-span-4">
            <Recurso
              titulo="Custo da viagem com mapa"
              desc="Rota de caminhão desenhada, km, diesel pelo consumo, praças de pedágio contadas sozinhas e o piso mínimo da ANTT para saber se o frete vale a pena."
              plano="premium"
              publico={["Motorista", "Cliente"]}
            >
              <MiniCustoViagem />
            </Recurso>
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.06}>
            <Recurso
              titulo="Frete líquido na Reforma"
              desc="Quanto sobra depois da CBS e do IBS, ou quanto cobrar para receber o que você quer. Conferido na calculadora da Receita."
              plano="premium"
              publico={["Motorista", "Cliente"]}
            >
              <MiniFreteLiquido />
            </Recurso>
          </Reveal>

          <Reveal className="md:col-span-2">
            <Recurso
              titulo="Busca por rota e cidade"
              desc="As 724 cidades de SP e MS. Filtre por origem, destino, valor e urgência e veja só o que serve para o seu caminhão."
              plano="gratis"
              publico={["Motorista"]}
            >
              <MiniBusca />
            </Recurso>
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.06}>
            <Recurso
              titulo="Conversa direta, sem atravessador"
              desc="Valor, coleta e descarga combinados no chat, entre quem tem carga e quem roda. Ninguém fica com parte do frete."
              plano="gratis"
              publico={["Motorista", "Cliente"]}
            >
              <MiniChat />
            </Recurso>
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.12}>
            <Recurso
              titulo="Reputação e selo verificado"
              desc="Nota a cada frete entregue e selo para motorista com CNH e veículo conferidos. Você sabe com quem está fechando."
              plano="gratis"
              publico={["Motorista", "Cliente"]}
            >
              <MiniReputacao />
            </Recurso>
          </Reveal>

          <Reveal className="md:col-span-2">
            <Recurso
              titulo="Anúncio em menos de um minuto"
              desc="Origem, destino, carga e valor. O frete já aparece para quem roda o corredor."
              plano="gratis"
              publico={["Cliente"]}
            >
              <MiniPublicar />
            </Recurso>
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.06}>
            <Recurso
              titulo="Relatório para o contador"
              desc="Fretes do período com base de cálculo, CBS e IBS de cada um. Sai em PDF e em planilha, pronto para mandar ao escritório."
              plano="premium"
              publico={["Motorista", "Cliente"]}
            >
              <MiniRelatorio />
            </Recurso>
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.12}>
            <Recurso
              titulo="Destaque e publicações ilimitadas"
              desc="Seus fretes aparecem primeiro na busca, com borda dourada, e você publica quantos quiser por mês."
              plano="premium"
              publico={["Cliente"]}
            >
              <MiniDestaque />
            </Recurso>
          </Reveal>
        </div>

        <Reveal className="mt-6">
          <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <MessageSquare className="size-4" />
            Sem comissão em nenhum plano: o valor combinado é de quem faz a viagem.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
