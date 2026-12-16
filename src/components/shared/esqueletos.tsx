import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* Esqueletos de carregamento no formato de cada tela do site. */

function Status({ texto = "Carregando", children, className }: { texto?: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{texto}</span>
      {children}
    </div>
  );
}

/** Título e descrição de página. */
export function EsqueletoCabecalho() {
  return (
    <div>
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
    </div>
  );
}

/** Card de frete (tira escura da ordem, rota, valor, carga e etiquetas). */
export function EsqueletoFreteCard() {
  return (
    <div className="surface flex flex-col overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between bg-carbon-900 px-4 py-2.5">
        <Skeleton escuro className="h-3 w-24" />
        <Skeleton escuro className="h-3 w-14" />
      </div>
      <div className="px-4 pb-4 pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2.5">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <div className="flex flex-col items-end gap-2">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
        <Skeleton className="mt-4 h-3.5 w-4/5" />
        <div className="mt-3 flex gap-1.5">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-16" />
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-border/60 px-4 py-3">
        <Skeleton className="h-3 w-20" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

/** Grade de cards de frete. */
export function EsqueletoGradeFretes({ quantidade = 6, className }: { quantidade?: number; className?: string }) {
  return (
    <Status texto="Carregando fretes" className={cn("mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3", className)}>
      {Array.from({ length: quantidade }, (_, i) => (
        <EsqueletoFreteCard key={i} />
      ))}
    </Status>
  );
}

/** Card simples (anúncio de caminhão, viagem, plano). */
export function EsqueletoCard({ linhas = 3 }: { linhas?: number }) {
  return (
    <div className="surface rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-2.5 h-3 w-2/3" />
        </div>
        <Skeleton className="h-8 w-28 rounded-lg" />
      </div>
      <div className="mt-4 space-y-2">
        {Array.from({ length: linhas }, (_, i) => (
          <Skeleton key={i} className={cn("h-3", i === linhas - 1 ? "w-2/5" : "w-full")} />
        ))}
      </div>
    </div>
  );
}

/** Grade de cards simples. */
export function EsqueletoGradeCards({ quantidade = 6, className }: { quantidade?: number; className?: string }) {
  return (
    <Status className={cn("mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3", className)}>
      {Array.from({ length: quantidade }, (_, i) => (
        <EsqueletoCard key={i} />
      ))}
    </Status>
  );
}

/** Lista de cards empilhados (viagens, histórico). */
export function EsqueletoListaCards({ quantidade = 3, className }: { quantidade?: number; className?: string }) {
  return (
    <Status className={cn("mt-8 space-y-4", className)}>
      {Array.from({ length: quantidade }, (_, i) => (
        <EsqueletoCard key={i} linhas={2} />
      ))}
    </Status>
  );
}

/** Linhas com avatar redondo (conversas, interessados, suporte). */
export function EsqueletoLinhas({
  quantidade = 5,
  avatar = true,
  className,
}: {
  quantidade?: number;
  avatar?: boolean;
  className?: string;
}) {
  return (
    <Status className={cn("divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card", className)}>
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          {avatar && <Skeleton className="size-10 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-10" />
            </div>
            <Skeleton className={cn("mt-2 h-3", i % 2 ? "w-1/2" : "w-3/4")} />
          </div>
        </div>
      ))}
    </Status>
  );
}

/** Linhas finas (rotas de alerta). */
export function EsqueletoItensLista({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <>
      {Array.from({ length: quantidade }, (_, i) => (
        <li key={i} aria-hidden className="flex items-center justify-between gap-3 rounded-xl border border-foreground/[0.08] bg-background px-4 py-3.5">
          <Skeleton className={cn("h-4", i % 2 ? "w-2/5" : "w-1/2")} />
          <Skeleton className="h-7 w-7 rounded-lg" />
        </li>
      ))}
    </>
  );
}

/** Conversa aberta: cabeçalho, balões e campo de mensagem. */
export function EsqueletoChat() {
  const baloes = [
    { lado: "esq", w: "w-48" },
    { lado: "dir", w: "w-56" },
    { lado: "esq", w: "w-64" },
    { lado: "dir", w: "w-40" },
    { lado: "esq", w: "w-52" },
  ];
  return (
    <Status texto="Abrindo conversa" className="container max-w-3xl py-6">
      <div className="surface flex items-center gap-3 rounded-2xl p-4">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-56 max-w-full" />
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {baloes.map((b, i) => (
          <div key={i} className={cn("flex", b.lado === "dir" ? "justify-end" : "justify-start")}>
            <Skeleton
              escuro={b.lado === "dir"}
              className={cn(
                "h-10 max-w-[85%] rounded-2xl",
                b.w,
                b.lado === "dir" ? "rounded-br-md bg-carbon-900" : "rounded-bl-md",
              )}
            />
          </div>
        ))}
      </div>
      <div className="mt-6 flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-xl" />
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
    </Status>
  );
}

/** Página de detalhe de um frete. */
export function EsqueletoDetalheFrete() {
  return (
    <Status texto="Carregando frete" className="container max-w-3xl py-10">
      <Skeleton className="h-4 w-28" />
      <div className="mt-6 flex items-end justify-between gap-4">
        <div className="flex-1">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="mt-3 h-4 w-1/2" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <div className="mt-8">
        <EsqueletoFreteCard />
      </div>
      <div className="surface mt-6 rounded-2xl p-5">
        <Skeleton className="h-4 w-40" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
    </Status>
  );
}

/** Formulário (publicar, editar). */
export function EsqueletoFormulario({ campos = 6, comCabecalho = true }: { campos?: number; comCabecalho?: boolean }) {
  return (
    <Status className={comCabecalho ? "container max-w-3xl py-10" : undefined}>
      {comCabecalho && <EsqueletoCabecalho />}
      <div className={cn("surface rounded-2xl p-6", comCabecalho && "mt-8")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: campos }, (_, i) => (
            <div key={i} className={i === campos - 1 ? "sm:col-span-2" : undefined}>
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className={cn("mt-2 rounded-lg", i === campos - 1 ? "h-24" : "h-10")} />
            </div>
          ))}
        </div>
        <Skeleton className="mt-6 h-11 w-full rounded-lg sm:w-44" />
      </div>
    </Status>
  );
}

/** Página de perfil. */
export function EsqueletoPerfil() {
  return (
    <Status texto="Carregando perfil" className="container max-w-3xl py-10">
      <div className="surface rounded-2xl p-6">
        <div className="flex items-center gap-5">
          <Skeleton className="size-20 shrink-0 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-6 w-48 max-w-full" />
            <Skeleton className="mt-2.5 h-3.5 w-32" />
          </div>
          <Skeleton className="hidden h-9 w-24 rounded-lg sm:block" />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
      <div className="surface mt-6 rounded-2xl p-6">
        <Skeleton className="h-5 w-40" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
    </Status>
  );
}

/** Painel de números (painel e admin). */
export function EsqueletoIndicadores({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <div
      className={cn(
        "grid gap-4",
        quantidade >= 4 ? "grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3",
      )}
    >
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="surface rounded-2xl p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-8 w-16" />
          <Skeleton className="mt-3 h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

/** Painel do administrador: números e uma tabela. */
export function EsqueletoAdmin() {
  return (
    <Status className="mt-6">
      <EsqueletoIndicadores quantidade={8} />
      <div className="mt-6 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-lg" />
        ))}
      </div>
      <EsqueletoLinhas quantidade={6} avatar={false} className="mt-4" />
    </Status>
  );
}

/** Página interna genérica: título e grade de cards de frete. */
export function EsqueletoPaginaApp() {
  return (
    <Status className="container py-10">
      <EsqueletoCabecalho />
      <div className="mt-8">
        <EsqueletoIndicadores />
      </div>
      <EsqueletoGradeFretes quantidade={3} className="mt-8" />
    </Status>
  );
}

/** Topo do app (logo, menu e avatar) enquanto o login é conferido. */
export function EsqueletoTopo() {
  return (
    <div className="glass sticky top-0 z-40">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Skeleton className="h-7 w-32" />
        <div className="hidden items-center gap-5 md:flex">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-3.5 w-16" />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="size-9 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** App inteiro (topo + página) enquanto o login carrega. */
export function EsqueletoApp() {
  return (
    <div className="area-app min-h-screen">
      <EsqueletoTopo />
      <EsqueletoPaginaApp />
    </div>
  );
}

/** Telas de entrar e cadastro. */
export function EsqueletoAuth() {
  return (
    <Status className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-3 flex justify-center">
          <Skeleton className="h-9 w-40" />
        </div>
        <div className="mb-8 flex justify-center">
          <Skeleton className="h-3 w-48" />
        </div>
        <div className="surface rounded-2xl p-6 sm:p-8">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-2 h-3.5 w-56" />
          <div className="mt-6 space-y-5">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i}>
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="mt-2 h-10 rounded-lg" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-6 h-11 rounded-lg" />
          <Skeleton className="mt-3 h-11 rounded-lg" />
        </div>
      </div>
    </Status>
  );
}

/** Página pública (link do frete, acompanhamento). */
export function EsqueletoPaginaPublica() {
  return (
    <Status className="min-h-screen">
      <div className="container flex h-16 items-center justify-between">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <div className="container max-w-3xl py-10">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="mt-3 h-4 w-1/2" />
        <Skeleton className="mt-8 h-64 w-full rounded-2xl" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
    </Status>
  );
}
