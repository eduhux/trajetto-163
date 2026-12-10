"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Map as MapaIcone, Share2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { ETAPAS, type EtapaEntrega } from "@/lib/entregas/etapas";
import { cn } from "@/lib/utils";
import { LocalizacaoMotorista } from "./localizacao-motorista";

interface Entrega {
  motoristaUid: string;
  motoristaNome: string;
  etapas: Partial<Record<EtapaEntrega, number>>;
  link: string | null;
}

/** A entrega é achada pela conversa do chat ou direto pelo frete (combinado pelo WhatsApp). */
export type AlvoEntrega = { conversaId: string; freteId?: undefined } | { freteId: string; conversaId?: undefined };

async function chamar(metodo: "GET" | "POST", alvo: AlvoEntrega, corpo: Record<string, unknown> = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Entre na sua conta.");
  const token = await user.getIdToken();
  const q = alvo.conversaId
    ? `conversaId=${encodeURIComponent(alvo.conversaId)}`
    : `freteId=${encodeURIComponent(alvo.freteId!)}`;
  const res = await fetch(metodo === "GET" ? `/api/entrega?${q}` : "/api/entrega", {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: metodo === "POST" ? JSON.stringify({ ...alvo, ...corpo }) : undefined,
  });
  const d = (await res.json().catch(() => ({}))) as { entrega?: Entrega | null; erro?: string; outroMotorista?: boolean };
  if (!res.ok) throw new Error(d.erro ?? "Falha.");
  return d;
}

const hora = (ms?: number) =>
  ms ? new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

/**
 * Barra de acompanhamento no chat. O motorista marca as etapas; o cliente
 * acompanha e manda o link para quem vai receber a carga.
 */
export function AcompanhamentoEntrega({
  alvo,
  souCliente,
  freteAtivo,
  semBorda = false,
}: {
  alvo: AlvoEntrega;
  souCliente: boolean;
  freteAtivo: boolean;
  /** Dentro de um cartão (Meus fretes, Viagens), sem a borda de baixo do chat. */
  semBorda?: boolean;
}) {
  const [entrega, setEntrega] = useState<Entrega | null | undefined>(undefined);
  const [bloqueado, setBloqueado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const carregar = useCallback(() => {
    chamar("GET", alvo)
      .then((d) => {
        setEntrega(d.entrega ?? null);
        setBloqueado(!!d.outroMotorista);
      })
      .catch(() => setEntrega(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo.conversaId, alvo.freteId]);

  useEffect(carregar, [carregar]);

  if (entrega === undefined || bloqueado) return null;
  // Cliente só vê a barra depois que o motorista começou a marcar.
  if (souCliente && !entrega) return null;
  if (!entrega && !freteAtivo) return null;

  const proxima = ETAPAS.find((e) => !entrega?.etapas[e.id]);
  const url = entrega?.link && typeof window !== "undefined" ? `${window.location.origin}${entrega.link}` : null;

  async function marcar(etapa: EtapaEntrega) {
    setOcupado(true);
    setErro(null);
    try {
      const d = await chamar("POST", alvo, { etapa });
      setEntrega(d.entrega ?? null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setOcupado(false);
    }
  }

  async function copiar() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* sem permissão */
    }
  }

  return (
    <div className={cn(semBorda ? "" : "border-b border-foreground/[0.08] bg-card px-4 py-3")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ol className="flex flex-1 items-center gap-1.5">
          {ETAPAS.map((e, i) => {
            const feito = !!entrega?.etapas[e.id];
            return (
              <li key={e.id} className="flex min-w-0 flex-1 items-center gap-1.5">
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                    feito ? "border-trajetto bg-trajetto text-white" : "border-foreground/20 text-muted-foreground",
                  )}
                >
                  {feito ? <Check className="size-3" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={cn("block truncate text-xs", feito ? "font-medium" : "text-muted-foreground")}>
                    {e.rotulo}
                  </span>
                  {feito && (
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {hora(entrega?.etapas[e.id])}
                    </span>
                  )}
                </span>
                {i < ETAPAS.length - 1 && (
                  <span className={cn("h-px flex-1", feito ? "bg-trajetto/50" : "bg-foreground/10")} />
                )}
              </li>
            );
          })}
        </ol>

        {!souCliente && proxima && (
          <Button variant="primary" size="sm" disabled={ocupado} onClick={() => marcar(proxima.id)}>
            {ocupado && <Loader2 className="size-4 animate-spin" />}
            {proxima.acao}
          </Button>
        )}
        {url && (
          <span className="flex items-center gap-1">
            {entrega?.etapas.em_viagem && !entrega.etapas.entregue && (
              <Button asChild variant="outline" size="sm">
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <MapaIcone className="size-4" /> Ver no mapa
                </a>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={copiar}>
              {copiado ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copiado ? "Copiado" : "Link de acompanhamento"}
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Acompanhe a entrega da carga pelo Trajjeto 163: ${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Mandar o link no WhatsApp"
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <Share2 className="size-4" />
            </a>
          </span>
        )}
      </div>
      {!souCliente && entrega?.etapas.em_viagem && !entrega.etapas.entregue && (
        <LocalizacaoMotorista alvo={alvo} />
      )}
      {!entrega && !souCliente && (
        <p className="mt-2 text-xs text-muted-foreground">
          Fechou este frete? Marque cada etapa e o cliente acompanha sem precisar ligar.
        </p>
      )}
      {erro && <p className="mt-2 text-xs text-destructive">{erro}</p>}
    </div>
  );
}
