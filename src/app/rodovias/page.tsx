import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { ArrowUpRight, BellRing, Construction, Info, OctagonX, ShieldCheck, TrafficCone, TriangleAlert } from "lucide-react";
import { SiteHeader } from "@/components/landing/site-header";
import { SiteFooter } from "@/components/landing/site-footer";
import { Button } from "@/components/ui/button";
import {
  DIAS_NO_PORTAL,
  PAGINA_DNIT,
  listarAvisos,
  varrerAvisosDnit,
  type AvisoRodovia,
  type TipoAviso,
} from "@/lib/rodovias/dnit";
import { ESTADOS, NOMES_ESTADOS, type EstadoUF } from "@/types";
import { cn } from "@/lib/utils";
import { FiltroEstado } from "./filtro-estado";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ uf?: string }>;
}): Promise<Metadata> {
  const { uf } = await searchParams;
  const estado = ESTADOS.includes(uf as EstadoUF) ? NOMES_ESTADOS[uf as EstadoUF] : null;
  const titulo = estado ? `Rodovias interditadas em ${estado}` : "Rodovias interditadas hoje";
  return {
    title: titulo,
    description: `Interdições, bloqueios, pare e siga e liberações nas rodovias federais${estado ? ` de ${estado}` : " do Brasil"}, com os avisos oficiais do DNIT.`,
    alternates: { canonical: estado ? `/rodovias?uf=${uf}` : "/rodovias" },
  };
}

const TIPOS: Record<TipoAviso, { rotulo: string; icone: typeof Info; classe: string }> = {
  interdicao: { rotulo: "Interdição", icone: OctagonX, classe: "bg-red-600/10 text-red-700" },
  parcial: { rotulo: "Pare e siga", icone: TrafficCone, classe: "bg-amber-500/15 text-amber-800" },
  restricao: { rotulo: "Restrição", icone: TriangleAlert, classe: "bg-amber-500/15 text-amber-800" },
  obras: { rotulo: "Obras e desvios", icone: Construction, classe: "bg-secondary text-muted-foreground" },
  liberado: { rotulo: "Liberado", icone: ShieldCheck, classe: "bg-[#15803d]/10 text-[#15803d]" },
  aviso: { rotulo: "Aviso", icone: Info, classe: "bg-secondary text-muted-foreground" },
};

/** "há 3 h", "ontem às 19h45", "12/12 às 13h14" (horário de Brasília). */
function quando(ms: number) {
  const min = Math.round((Date.now() - ms) / 60_000);
  if (min < 60) return `há ${Math.max(1, min)} min`;
  if (min < 12 * 60) return `há ${Math.round(min / 60)} h`;
  const d = new Date(ms - 3 * 3600_000);
  const hoje = new Date(Date.now() - 3 * 3600_000);
  const hora = `${d.getUTCHours()}h${String(d.getUTCMinutes()).padStart(2, "0")}`;
  const mesmoDia = (a: Date, b: Date) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
  if (mesmoDia(d, hoje)) return `hoje às ${hora}`;
  if (mesmoDia(d, new Date(hoje.getTime() - 86_400_000))) return `ontem às ${hora}`;
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")} às ${hora}`;
}

function CardAviso({ aviso }: { aviso: AvisoRodovia }) {
  const t = TIPOS[aviso.tipo] ?? TIPOS.aviso;
  const Icone = t.icone;
  return (
    <li className="surface rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium", t.classe)}>
          <Icone className="size-3.5" /> {t.rotulo}
        </span>
        {aviso.uf && (
          <Link
            href={`/rodovias?uf=${aviso.uf}`}
            className="rounded-md bg-secondary px-2 py-1 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            {aviso.uf}
          </Link>
        )}
        {aviso.rodovias.map((r) => (
          <span key={r} className="rounded-md bg-carbon-900 px-2 py-1 font-mono text-xs text-white">
            {r}
          </span>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">{quando(aviso.publicadoMs)}</span>
      </div>
      <p className="mt-3 text-[15px] font-medium leading-snug">{aviso.titulo}</p>
      <a
        href={aviso.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1 text-sm text-trajetto underline-offset-4 hover:underline"
      >
        Ver o aviso completo no DNIT <ArrowUpRight className="size-3.5" />
      </a>
    </li>
  );
}

export default async function RodoviasPage({ searchParams }: { searchParams: Promise<{ uf?: string }> }) {
  const { uf: ufParam } = await searchParams;
  const uf = ESTADOS.includes(ufParam as EstadoUF) ? (ufParam as EstadoUF) : null;

  let todos = await listarAvisos().catch(() => [] as AvisoRodovia[]);
  if (!todos.length) {
    // Portal ainda vazio: lê o DNIT agora em vez de esperar a próxima visita.
    await varrerAvisosDnit();
    todos = await listarAvisos().catch(() => []);
  } else {
    // Busca avisos novos depois de responder, sem atrasar a página.
    after(varrerAvisosDnit);
  }

  const contagem: Record<string, number> = {};
  for (const a of todos) if (a.uf && a.tipo !== "liberado") contagem[a.uf] = (contagem[a.uf] ?? 0) + 1;

  const lista = uf ? todos.filter((a) => a.uf === uf) : todos;
  const bloqueios = lista.filter((a) => a.tipo === "interdicao" || a.tipo === "parcial" || a.tipo === "restricao");
  const outros = lista.filter((a) => !bloqueios.includes(a));

  return (
    <>
      <SiteHeader />
      <main className="container max-w-3xl pb-20 pt-28">
        <p className="font-mono text-xs text-trajetto">Portal de rodovias · Trajjeto 163</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">
          {uf ? `Rodovias de ${NOMES_ESTADOS[uf]}` : "Rodovias interditadas e alertas"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Interdições, pare e siga, restrições e liberações nas rodovias federais, com os avisos oficiais do DNIT
          dos últimos {DIAS_NO_PORTAL} dias.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <FiltroEstado uf={uf} contagem={contagem} />
          <p className="text-sm text-muted-foreground">
            {bloqueios.length} {bloqueios.length === 1 ? "bloqueio ou restrição" : "bloqueios e restrições"}
          </p>
        </div>

        <div className="surface mt-6 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-sm">
            <BellRing className="mt-0.5 size-4 shrink-0 text-trajetto" />
            Motorista: salve suas rotas e receba no celular os avisos de interdição dos estados por onde você roda.
          </p>
          <Button asChild variant="primary" size="sm" className="shrink-0">
            <Link href="/alertas">Avisar no meu celular</Link>
          </Button>
        </div>

        {lista.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-foreground/15 px-5 py-10 text-center text-sm text-muted-foreground">
            {uf
              ? `Nenhum aviso do DNIT para ${NOMES_ESTADOS[uf]} nos últimos ${DIAS_NO_PORTAL} dias.`
              : "Nenhum aviso carregado agora. Tente de novo em alguns minutos."}
          </p>
        ) : (
          <>
            {bloqueios.length > 0 && (
              <section className="mt-10">
                <h2 className="font-display text-lg font-semibold">Bloqueios e restrições</h2>
                <ul className="mt-4 space-y-3">
                  {bloqueios.map((a) => (
                    <CardAviso key={a.id} aviso={a} />
                  ))}
                </ul>
              </section>
            )}
            {outros.length > 0 && (
              <section className="mt-10">
                <h2 className="font-display text-lg font-semibold">Liberações, obras e outros avisos</h2>
                <ul className="mt-4 space-y-3">
                  {outros.map((a) => (
                    <CardAviso key={a.id} aviso={a} />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <p className="mt-10 text-xs leading-relaxed text-muted-foreground">
          Fonte:{" "}
          <a href={PAGINA_DNIT} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            Alertas DNIT
          </a>
          . A lista é atualizada sozinha várias vezes ao dia. Um aviso de interdição pode já ter sido resolvido: confira o
          aviso completo e as orientações da PRF antes de sair. Rodovias estaduais e trechos de concessionárias não
          entram aqui.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
