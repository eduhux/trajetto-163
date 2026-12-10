"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Truck } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { AcompanhamentoEntrega } from "@/features/entregas/acompanhamento";
import { IconeWhatsapp } from "@/features/fretes/components/botao-whatsapp";

interface Viagem {
  freteId: string;
  rota: string;
  carga: string;
  clienteNome: string;
  whatsapp: string | null;
  entregue: boolean;
}

/**
 * Viagens do motorista: os fretes que quem anunciou fechou com ele (pelo
 * WhatsApp ou pelo chat). Aqui ele marca as etapas e liga a localização.
 */
export default function ViagensPage() {
  const { perfil } = useAuth();
  const [viagens, setViagens] = useState<Viagem[] | null>(null);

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
        descricao="Fretes fechados com você. Marque a coleta, a viagem e a entrega, e quem anunciou acompanha no mapa."
      />

      {viagens === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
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
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
