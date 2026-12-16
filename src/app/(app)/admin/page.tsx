"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EsqueletoAdmin } from "@/components/shared/esqueletos";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  buscarDadosAdmin,
  acaoAdmin,
  type DadosAdmin,
} from "@/features/admin/services/admin-service";
import { PainelAdmin } from "@/features/admin/components/painel-admin";
import { AbaSuporte } from "@/features/admin/components/aba-suporte";
import {
  AbaAssinantes,
  AbaDenuncias,
  AbaFretes,
  AbaHistorico,
  AbaMotoristas,
  AbaSelos,
  AbaUsuarios,
  type AbaAdmin,
  type Executar,
} from "@/features/admin/components/abas";

export default function AdminPage() {
  const { perfil } = useAuth();
  const [aba, setAba] = useState<AbaAdmin>("motoristas");
  const [dados, setDados] = useState<DadosAdmin | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  // Ao clicar no alvo de uma denúncia, abre a aba certa já filtrada.
  const [buscaAlvo, setBuscaAlvo] = useState("");
  // Quantas conversas de suporte esperam resposta (atualiza ao responder).
  const [suporteAbertos, setSuporteAbertos] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setAtualizando(true);
    try {
      setDados(await buscarDadosAdmin());
      setErro(null);
    } catch {
      setErro("Não foi possível carregar os dados.");
    } finally {
      setAtualizando(false);
    }
  }, []);

  useEffect(() => {
    if (perfil?.admin) carregar();
  }, [perfil, carregar]);

  // Os avisos de suporte e de selo abrem direto na aba certa (?aba=suporte).
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("aba");
    if (a === "suporte" || a === "selos") setAba(a);
  }, []);

  const executar: Executar = useCallback(
    async (tipo, id, extra) => {
      try {
        await acaoAdmin(tipo, id, extra);
      } catch (e) {
        alert(e instanceof Error ? e.message : "Falha na ação.");
        throw e;
      }
      // Ver dados só grava no histórico; o resto atualiza a tela toda.
      if (tipo !== "dados_ver") await carregar();
    },
    [carregar],
  );

  if (!perfil) return null;

  if (!perfil.admin) {
    return (
      <main className="container max-w-lg py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-rodovia-400" />
        <h1 className="mt-4 font-display text-2xl font-medium">Acesso restrito</h1>
        <p className="mt-2 text-muted-foreground">Esta área é só para administradores.</p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/painel">Voltar ao painel</Link>
        </Button>
      </main>
    );
  }

  const r = dados?.resumo;
  const abas: { id: AbaAdmin; rotulo: string; qtd?: number }[] = [
    { id: "suporte", rotulo: "Suporte", qtd: suporteAbertos ?? r?.suporteAbertos },
    { id: "motoristas", rotulo: "Motoristas", qtd: r?.motoristasPendentes },
    { id: "selos", rotulo: "Selos", qtd: r?.selosPendentes },
    { id: "assinantes", rotulo: "Assinantes" },
    { id: "denuncias", rotulo: "Denúncias", qtd: r?.denunciasAbertas },
    { id: "fretes", rotulo: "Fretes" },
    { id: "usuarios", rotulo: "Usuários" },
    { id: "historico", rotulo: "Histórico" },
  ];

  function abrir(a: AbaAdmin, busca = "") {
    setBuscaAlvo(busca);
    setAba(a);
  }

  return (
    <main className="container max-w-5xl py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="lime" className="font-mono">
            Admin
          </Badge>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Administração</h1>
        </div>
        <Button variant="outline" size="sm" onClick={carregar} disabled={atualizando}>
          {atualizando && <Loader2 className="size-4 animate-spin" />}
          Atualizar
        </Button>
      </div>

      {!dados && !erro ? (
        <EsqueletoAdmin />
      ) : erro && !dados ? (
        <p className="py-10 text-center text-destructive">{erro}</p>
      ) : (
        dados && (
          <>
            <div className="mt-6">
              <PainelAdmin dados={dados} onAbrir={(a) => abrir(a)} />
            </div>

            <nav className="-mx-4 mt-8 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
              <div className="inline-flex min-w-full gap-1 rounded-full border border-foreground/[0.08] bg-card p-1 sm:flex">
                {abas.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => abrir(a.id)}
                    className={cn(
                      "relative flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm transition-colors sm:flex-1",
                      aba === a.id ? "text-white" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {aba === a.id && (
                      <motion.span
                        layoutId="aba-admin"
                        className="absolute inset-0 rounded-full bg-carbon-900"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span className="relative">{a.rotulo}</span>
                    {!!a.qtd && (
                      <span className="tabular relative rounded-full bg-[#f2b134] px-1.5 font-mono text-[10px] font-semibold leading-4 text-carbon-900">
                        {a.qtd}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </nav>

            <div className="mt-6">
              {aba === "motoristas" && <AbaMotoristas lista={dados.motoristas} executar={executar} />}
              {aba === "assinantes" && (
                <AbaAssinantes lista={dados.assinantes} usuarios={dados.usuarios} executar={executar} />
              )}
              {aba === "denuncias" && (
                <AbaDenuncias
                  lista={dados.denuncias}
                  executar={executar}
                  onVerAlvo={(d) =>
                    d.tipo === "frete"
                      ? abrir("fretes", d.alvoId)
                      : abrir("usuarios", d.alvoNome)
                  }
                />
              )}
              {aba === "fretes" && (
                <AbaFretes key={buscaAlvo} lista={dados.fretes} executar={executar} buscaInicial={buscaAlvo} />
              )}
              {aba === "usuarios" && (
                <AbaUsuarios key={buscaAlvo} lista={dados.usuarios} executar={executar} buscaInicial={buscaAlvo} />
              )}
              {aba === "historico" && <AbaHistorico lista={dados.historico} />}
              {aba === "suporte" && <AbaSuporte onMudou={setSuporteAbertos} />}
              {aba === "selos" && <AbaSelos lista={dados.selos ?? []} executar={executar} />}
            </div>
          </>
        )
      )}
    </main>
  );
}
