"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navigation, Search, Truck, Undo2 } from "lucide-react";
import { listarFretesAtivos } from "@/features/fretes/services/frete-service";
import type { FreteDoc } from "@/types";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { AcompanhamentoEntrega } from "@/features/entregas/acompanhamento";
import { IconeWhatsapp } from "@/features/fretes/components/botao-whatsapp";
import { EsqueletoListaCards } from "@/components/shared/esqueletos";

interface Viagem {
  freteId: string;
  rota: string;
  carga: string;
  clienteNome: string;
  whatsapp: string | null;
  entregue: boolean;
  ufDestino: string;
  cidadeDestino: string;
}

/**
 * Frete de volta: o motorista não precisa voltar vazio. Mostra quantos fretes
 * saem da cidade (e do estado) onde ele vai descarregar.
 */
function FreteDeVolta({ v, ativos }: { v: Viagem; ativos: FreteDoc[] | null }) {
  if (!v.ufDestino || !v.cidadeDestino) return null;
  const doEstado = ativos?.filter((f) => f.estadoOrigem === v.ufDestino) ?? [];
  const daCidade = doEstado.filter((f) => f.cidadeOrigem === v.cidadeDestino);
  const q = (cidade: boolean) =>
    `?origem=${encodeURIComponent(v.ufDestino)}${cidade ? `&cidade=${encodeURIComponent(v.cidadeDestino)}` : ""}`;

  return (
    <div className="mt-4 rounded-xl border border-trajetto/25 bg-trajetto/[0.06] p-4">
      <p className="flex items-center gap-2 text-sm font-medium">
        <Undo2 className="size-4 text-trajetto" /> Frete de volta saindo de {v.cidadeDestino}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {ativos === null
          ? <span className="esqueleto inline-block h-3.5 w-64 max-w-full align-middle" aria-label="Procurando fretes" />
          : daCidade.length
            ? `${daCidade.length} ${daCidade.length === 1 ? "frete sai" : "fretes saem"} de ${v.cidadeDestino} e ${doEstado.length} do ${v.ufDestino} agora.`
            : doEstado.length
              ? `Nenhum saindo de ${v.cidadeDestino} agora, mas ${doEstado.length} ${doEstado.length === 1 ? "sai" : "saem"} do ${v.ufDestino}.`
              : `Nenhum frete saindo do ${v.ufDestino} agora. Anuncie que vai estar vazio lá e as empresas te chamam.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {doEstado.length > 0 && (
          <Button asChild variant="primary" size="sm">
            <Link href={`/fretes${q(daCidade.length > 0)}`}>
              <Search className="size-4" /> Ver fretes de volta
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <Link href={`/disponivel?uf=${encodeURIComponent(v.ufDestino)}&cidade=${encodeURIComponent(v.cidadeDestino)}`}>
            <Navigation className="size-4" /> Anunciar que estou vazio lá
          </Link>
        </Button>
      </div>
    </div>
  );
}

/**
 * Viagens do motorista: os fretes que quem anunciou fechou com ele (pelo
 * WhatsApp ou pelo chat). Aqui ele marca as etapas e liga a localização.
 */
export default function ViagensPage() {
  const { perfil } = useAuth();
  const [viagens, setViagens] = useState<Viagem[] | null>(null);
  const [ativos, setAtivos] = useState<FreteDoc[] | null>(null);
  const emAndamento = viagens?.some((v) => !v.entregue) ?? false;

  useEffect(() => {
    if (!emAndamento) return;
    listarFretesAtivos()
      .then(setAtivos)
      .catch(() => setAtivos([]));
  }, [emAndamento]);

  useEffect(() => {
    (async () => {
      const u = auth.currentUser;
      if (!u) return;
      const res = await fetch("/api/viagens", { headers: { Authorization: `Bearer ${await u.getIdToken()}` } });
      const d = (await res.json().catch(() => ({}))) as { viagens?: Viagem[] };
      setViagens(d.viagens ?? []);
    })().catch(() => setViagens([]));
  }, [perfil?.uid]);

  if (!perfil) return null;

  return (
    <main className="container max-w-3xl py-10">
      <CabecalhoPagina
        titulo="Minhas viagens"
        descricao="Fretes fechados com você. Marque as etapas, ligue a localização e já veja o frete de volta."
      />

      {viagens === null ? (
        <EsqueletoListaCards />
      ) : viagens.length === 0 ? (
        <EstadoVazio
          icone={Truck}
          titulo="Nenhuma viagem ainda"
          descricao="Chame quem anunciou pelo WhatsApp ou pelo chat. Quando ele fechar o frete com você, a viagem aparece aqui."
          acao={
            <Button asChild variant="primary" size="md">
              <Link href="/fretes">Buscar fretes</Link>
            </Button>
          }
        />
      ) : (
        <ul className="mt-8 space-y-4">
          {viagens.map((v) => (
            <li key={v.freteId} className="surface rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{v.rota}</p>
                  <p className="text-sm text-muted-foreground">
                    {v.carga} · {v.clienteNome}
                  </p>
                </div>
                {v.whatsapp && (
                  <Button asChild variant="outline" size="sm">
                    <a href={v.whatsapp} target="_blank" rel="noopener noreferrer">
                      <IconeWhatsapp className="size-4" /> Falar com quem anunciou
                    </a>
                  </Button>
                )}
              </div>
              <div className="mt-4">
                <AcompanhamentoEntrega alvo={{ freteId: v.freteId }} souCliente={false} freteAtivo semBorda />
              </div>
              {!v.entregue && <FreteDeVolta v={v} ativos={ativos} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
