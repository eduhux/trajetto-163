"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, Calculator, PlusCircle, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FreteCard } from "@/features/fretes/components/frete-card";
import {
  LinhaDado,
  PainelDeBordo,
  type Indicador,
} from "@/features/painel/components/cartoes-painel";
import { AvisoVerificacao } from "@/features/painel/components/aviso-verificacao";
import { OnboardingTutorial } from "@/components/shared/onboarding-tutorial";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useUIStore } from "@/stores";
import {
  listarFretesDoUsuario,
  listarFretesRealizados,
} from "@/features/fretes/services/frete-service";
import { isPremium, nomePro, rotuloDoPlano } from "@/config/planos";
import type { FreteDoc } from "@/types";
import { EsqueletoGradeFretes } from "@/components/shared/esqueletos";

export default function PainelPage() {
  const { perfil, motorista } = useAuth();
  const naoLidas = useUIStore((s) => s.totalNaoLidasChat);
  const [fretes, setFretes] = useState<FreteDoc[] | null>(null);
  const [mostrarTutorial, setMostrarTutorial] = useState(false);

  const ehMotorista = perfil?.tipoConta === "motorista";

  // Carrega os fretes do usuário para os números do painel.
  useEffect(() => {
    if (!perfil) return;
    const fonte = ehMotorista
      ? listarFretesRealizados(perfil.uid)
      : listarFretesDoUsuario(perfil.uid);
    fonte.then(setFretes).catch(() => setFretes([]));
  }, [perfil, ehMotorista]);

  // Mini tutorial no primeiro acesso (marca local por usuário).
  useEffect(() => {
    if (!perfil) return;
    const chave = `trajetto_onboarding_${perfil.uid}`;
    if (localStorage.getItem(chave) !== "1") setMostrarTutorial(true);
  }, [perfil]);

  function fecharTutorial() {
    if (perfil) localStorage.setItem(`trajetto_onboarding_${perfil.uid}`, "1");
    setMostrarTutorial(false);
  }

  if (!perfil) return null;

  const carregando = fretes === null;
  const n = (v: number) => (carregando ? "—" : String(v));

  const ativos = fretes?.filter((f) => f.status === "ativo").length ?? 0;
  const finalizados = fretes?.filter((f) => f.status === "finalizado").length ?? 0;
  const realizados = fretes?.length ?? 0;
  const media = motorista?.avaliacaoMedia
    ? motorista.avaliacaoMedia.toFixed(1)
    : "—";

  const recentes = (
    ehMotorista ? (fretes ?? []) : (fretes ?? []).filter((f) => f.status === "ativo")
  ).slice(0, 3);

  const indicadores: Indicador[] = ehMotorista
    ? [
        {
          rotulo: "Fretes realizados",
          valor: n(realizados),
          href: "/realizados",
          acao: "Ver histórico",
        },
        {
          rotulo: "Avaliação média",
          valor: media,
          sub: `${motorista?.totalAvaliacoes ?? 0} avaliações`,
        },
        {
          rotulo: "Mensagens novas",
          valor: String(naoLidas),
          aoVivo: naoLidas > 0,
          href: "/mensagens",
          acao: "Abrir conversas",
        },
      ]
    : [
        {
          rotulo: "Fretes ativos",
          valor: n(ativos),
          aoVivo: ativos > 0,
          href: "/meus-fretes",
          acao: "Ver meus fretes",
        },
        {
          rotulo: "Finalizados",
          valor: n(finalizados),
          href: "/meus-fretes",
          acao: "Baixar relatório",
        },
        {
          rotulo: "Mensagens novas",
          valor: String(naoLidas),
          aoVivo: naoLidas > 0,
          href: "/mensagens",
          acao: "Abrir conversas",
        },
      ];

  const premium = isPremium(perfil.plano);

  return (
    <main className="container py-10">
      {/* Cabeçalho: quem é e o que fazer agora */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{ehMotorista ? "Motorista" : "Cliente"}</span>
            <span aria-hidden className="text-foreground/25">/</span>
            {premium ? (
              <span className="selo-premium rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
                {rotuloDoPlano(perfil.plano, perfil.tipoConta)}
              </span>
            ) : (
              <span>Plano Gratuito</span>
            )}
            <span aria-hidden className="text-foreground/25">/</span>
            <Link href="/assinatura" className="underline-offset-4 hover:text-foreground hover:underline">
              Gerenciar assinatura
            </Link>
          </p>
          <h1 className="mt-2 truncate font-display text-3xl font-medium tracking-tight sm:text-4xl">
            {perfil.nomeCompleto}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {ehMotorista
              ? "Cargas pesadas esperando carreta nas cidades que você roda."
              : "Publique uma carga ou acompanhe seus anúncios."}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {ehMotorista ? (
            <>
              <Button asChild variant="outline" size="md">
                <Link href="/frete-liquido">
                  <Calculator /> Frete líquido
                </Link>
              </Button>
              <Button asChild variant="primary" size="md">
                <Link href="/fretes">
                  <Search /> Buscar fretes
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="outline" size="md">
                <Link href="/fretes">
                  <Search /> Buscar fretes
                </Link>
              </Button>
              <Button asChild variant="primary" size="md">
                <Link href="/publicar">
                  <PlusCircle /> Publicar frete
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {ehMotorista && (
        <div className="mt-8">
          <AvisoVerificacao motorista={motorista} />
          <Link
            href="/alertas"
            className="group mt-3 flex items-center justify-between gap-4 rounded-2xl border border-trajetto/20 bg-trajetto/[0.05] p-4 transition-colors hover:bg-trajetto/[0.09]"
          >
            <span className="flex gap-3">
              <BellRing className="mt-0.5 size-5 shrink-0 text-trajetto" />
              <span>
                <span className="block font-medium">Não volte vazio</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Salve suas rotas, ida e volta, e receba no celular o aviso de cada frete que aparecer nelas.
                </span>
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-trajetto transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {/* Painel de bordo */}
      <div className="mt-8">
        <PainelDeBordo indicadores={indicadores} />
      </div>

      {/* Fretes ativos / atividade recente */}
      {carregando && (
        <section className="mt-8">
          <div className="esqueleto mb-4 h-6 w-48" />
          <EsqueletoGradeFretes quantidade={3} className="mt-0" />
        </section>
      )}

      {recentes.length > 0 && (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold">
              {ehMotorista ? "Atividade recente" : "Seus fretes ativos"}
            </h2>
            <Link
              href={ehMotorista ? "/realizados" : "/meus-fretes"}
              className="text-sm text-trajetto underline-offset-4 hover:underline"
            >
              Ver todos
            </Link>
          </div>
          <div className="grade-fretes grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recentes.map((f) => (
              <FreteCard
                key={f.id}
                frete={f}
                acao={
                  ehMotorista ? undefined : (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/meus-fretes/${f.id}`}>Abrir</Link>
                    </Button>
                  )
                }
              />
            ))}
          </div>
        </section>
      )}

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
      {/* Dados da conta */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Seus dados</h2>
          <Link
            href="/perfil"
            className="text-sm text-trajetto underline-offset-4 hover:underline"
          >
            Editar
          </Link>
        </div>
        <div className="divide-y divide-border/70 border-y border-border/70">
          <LinhaDado rotulo="E-mail" valor={perfil.email} />
          <LinhaDado rotulo="Cidade" valor={`${perfil.cidade} · ${perfil.estado}`} />
          <LinhaDado rotulo="Telefone" valor={perfil.telefone} />
        </div>
      </section>

      {/* Upgrade Premium */}
      {!premium && (
        <div className="surface premium-borda premium-brilho relative flex flex-col gap-3 overflow-hidden rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-rodovia/15 text-rodovia-500">
              <Sparkles className="size-5" />
            </span>
            <div>
              <p className="font-medium">Conheça o {nomePro(perfil.tipoConta)}</p>
              <p className="text-sm text-muted-foreground">
                {ehMotorista
                  ? "Receba o alerta de frete novo antes dos outros motoristas e ganhe o Selo Profissional."
                  : "Seus fretes em destaque no topo da busca e o Selo Profissional da empresa."}
              </p>
            </div>
          </div>
          <Button asChild variant="premium" size="md" className="relative shrink-0">
            <Link href="/planos">Ver planos</Link>
          </Button>
        </div>
      )}
      </div>

      {mostrarTutorial && (
        <OnboardingTutorial tipoConta={perfil.tipoConta} onClose={fecharTutorial} />
      )}
    </main>
  );
}
