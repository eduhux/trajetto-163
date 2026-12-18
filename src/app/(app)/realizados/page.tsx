"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PackageCheck, Search, CheckCircle2, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EsqueletoGradeFretes } from "@/components/shared/esqueletos";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { FreteCard } from "@/features/fretes/components/frete-card";
import { AvaliarClienteDialog } from "@/features/avaliacoes/components/avaliar-cliente-dialog";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { listarFretesRealizados } from "@/features/fretes/services/frete-service";
import { responderFreteFinalizado } from "@/features/avaliacoes/services/avaliacao-service";
import { RelatorioDialog } from "@/features/fretes/components/relatorio-dialog";
import type { FreteDoc } from "@/types";

export default function FretesRealizadosPage() {
  const { perfil } = useAuth();
  const [fretes, setFretes] = useState<FreteDoc[] | null>(null);
  const [avaliar, setAvaliar] = useState<FreteDoc | null>(null);
  const [relatorio, setRelatorio] = useState(false);
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const [erroResposta, setErroResposta] = useState<string | null>(null);

  async function responder(f: FreteDoc, aceitar: boolean) {
    setRespondendo(f.id);
    setErroResposta(null);
    try {
      await responderFreteFinalizado(f.id, aceitar);
      setFretes((atual) =>
        aceitar
          ? (atual ?? []).map((x) => (x.id === f.id ? { ...x, confirmacaoMotorista: "confirmada" } : x))
          : (atual ?? []).filter((x) => x.id !== f.id),
      );
    } catch (e) {
      setErroResposta(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setRespondendo(null);
    }
  }

  useEffect(() => {
    if (!perfil) return;
    listarFretesRealizados(perfil.uid)
      .then(setFretes)
      .catch(() => setFretes([]));
  }, [perfil]);

  if (!perfil) return null;

  function marcarAvaliado(freteId: string) {
    setFretes((atual) =>
      (atual ?? []).map((f) => (f.id === freteId ? { ...f, clienteAvaliado: true } : f)),
    );
  }

  return (
    <main className="container py-10">
      <CabecalhoPagina
        titulo="Fretes realizados"
        descricao="Histórico das cargas que você transportou. Avalie os clientes que atendeu."
        acao={
          fretes && fretes.length > 0 ? (
            <Button
              variant="outline"
              size="md"
              onClick={() => setRelatorio(true)}
            >
              <FileDown className="size-4" /> Baixar relatório
            </Button>
          ) : undefined
        }
      />

      {fretes === null ? (
        <EsqueletoGradeFretes />
      ) : fretes.length === 0 ? (
        <EstadoVazio
          icone={PackageCheck}
          titulo="Nenhum frete realizado ainda"
          descricao="Quando você concluir uma carga, ela aparece aqui para você avaliar o cliente."
          acao={
            <Button asChild variant="primary" size="md">
              <Link href="/fretes">
                <Search className="size-4" /> Buscar cargas
              </Link>
            </Button>
          }
        />
      ) : (
        <>
        {erroResposta && <p className="mt-6 text-sm text-destructive">{erroResposta}</p>}
        <div className="mt-8 grade-fretes grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {fretes.map((f) => (
            <FreteCard
              key={f.id}
              frete={f}
              acao={
                f.confirmacaoMotorista === "pendente" ? (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-muted-foreground">
                      {f.clienteNome} registrou este frete no seu nome. Foi você?
                    </span>
                    <div className="flex gap-2">
                      <Button variant="primary" size="sm" disabled={respondendo === f.id} onClick={() => responder(f, true)}>
                        <CheckCircle2 className="size-4" /> Confirmar
                      </Button>
                      <Button variant="ghost" size="sm" disabled={respondendo === f.id} onClick={() => responder(f, false)}>
                        Não fui eu
                      </Button>
                    </div>
                  </div>
                ) : f.clienteAvaliado ? (
                  <Badge variant="lime">
                    <CheckCircle2 className="size-3" /> Cliente avaliado
                  </Badge>
                ) : (
                  <Button variant="primary" size="sm" onClick={() => setAvaliar(f)}>
                    Avaliar cliente
                  </Button>
                )
              }
            />
          ))}
        </div>
        </>
      )}

      {avaliar && (
        <AvaliarClienteDialog
          freteId={avaliar.id}
          clienteNome={avaliar.clienteNome}
          open={!!avaliar}
          onOpenChange={(o) => !o && setAvaliar(null)}
          onAvaliado={() => marcarAvaliado(avaliar.id)}
        />
      )}

      <RelatorioDialog
        open={relatorio}
        onOpenChange={setRelatorio}
        fretes={fretes ?? []}
        papel="motorista"
        nomePessoa={perfil.nomeCompleto}
      />
    </main>
  );
}
