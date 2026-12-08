"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PackageCheck, Search, CheckCircle2, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TelaCarregando } from "@/components/shared/loading";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { FreteCard } from "@/features/fretes/components/frete-card";
import { AvaliarClienteDialog } from "@/features/avaliacoes/components/avaliar-cliente-dialog";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { listarFretesRealizados } from "@/features/fretes/services/frete-service";
import { RelatorioDialog } from "@/features/fretes/components/relatorio-dialog";
import type { FreteDoc } from "@/types";

export default function FretesRealizadosPage() {
  const { perfil } = useAuth();
  const [fretes, setFretes] = useState<FreteDoc[] | null>(null);
  const [avaliar, setAvaliar] = useState<FreteDoc | null>(null);
  const [relatorio, setRelatorio] = useState(false);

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
        <TelaCarregando texto="Carregando seu histórico..." />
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
        <div className="mt-8 grade-fretes grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {fretes.map((f) => (
            <FreteCard
              key={f.id}
              frete={f}
              acao={
                f.clienteAvaliado ? (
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
