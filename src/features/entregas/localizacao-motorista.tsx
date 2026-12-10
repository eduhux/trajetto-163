"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MapPin, MapPinOff } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

const ENVIO_MS = 60_000;
type Alvo = { conversaId?: string; freteId?: string };
const chave = (alvo: Alvo) => `trajjeto-localizacao-${alvo.freteId ? `f-${alvo.freteId}` : alvo.conversaId}`;

async function enviar(alvo: Alvo, corpo: Record<string, unknown>) {
  const user = auth.currentUser;
  if (!user) return;
  const token = await user.getIdToken();
  const res = await fetch("/api/entrega", {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...alvo, ...corpo }),
  });
  if (!res.ok) {
    const d = (await res.json().catch(() => ({}))) as { erro?: string };
    throw new Error(d.erro ?? "Falha ao enviar.");
  }
}

type WakeLock = { release: () => Promise<void> };

/**
 * Botão do motorista para mandar a posição do celular enquanto a carga está
 * em viagem. Funciona com a página aberta; a tela fica acesa enquanto envia.
 */
export function LocalizacaoMotorista({ alvo }: { alvo: Alvo }) {
  const alvoId = `${alvo.conversaId ?? ""}|${alvo.freteId ?? ""}`;
  const [ativo, setAtivo] = useState(false);
  const [iniciando, setIniciando] = useState(false);
  const [ultimo, setUltimo] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const watchRef = useRef<number | null>(null);
  const enviadoRef = useRef(0);
  const wakeRef = useRef<WakeLock | null>(null);

  const manterTelaAcesa = useCallback(async () => {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
      if (nav.wakeLock && document.visibilityState === "visible") {
        wakeRef.current = await nav.wakeLock.request("screen");
      }
    } catch {
      /* navegador não deixa; segue sem */
    }
  }, []);

  const parar = useCallback(
    (avisarServidor: boolean) => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      wakeRef.current?.release().catch(() => {});
      wakeRef.current = null;
      setAtivo(false);
      try {
        localStorage.removeItem(chave(alvo));
      } catch {
        /* sem armazenamento */
      }
      if (avisarServidor) enviar(alvo, { parar: true }).catch(() => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [alvoId],
  );

  const comecar = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setErro("Este celular não libera a localização para o navegador.");
      return;
    }
    setErro(null);
    setIniciando(true);
    enviadoRef.current = 0;
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setIniciando(false);
        setAtivo(true);
        const agora = Date.now();
        if (agora - enviadoRef.current < ENVIO_MS) return;
        enviadoRef.current = agora;
        enviar(alvo, {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          precisao: pos.coords.accuracy,
        })
          .then(() => setUltimo(Date.now()))
          .catch((e) => setErro(e instanceof Error ? e.message : "Falha ao enviar."));
      },
      (e) => {
        setIniciando(false);
        setErro(
          e.code === e.PERMISSION_DENIED
            ? "A localização está bloqueada. Libere nas configurações do navegador e tente de novo."
            : "Não foi possível pegar a localização agora. Confira se o GPS está ligado.",
        );
        if (e.code === e.PERMISSION_DENIED) parar(false);
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 60_000 },
    );
    manterTelaAcesa();
    try {
      localStorage.setItem(chave(alvo), "1");
    } catch {
      /* sem armazenamento */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvoId, manterTelaAcesa, parar]);

  // Volta a enviar sozinho se o motorista reabrir a conversa com o envio ligado.
  useEffect(() => {
    let ligado = false;
    try {
      ligado = localStorage.getItem(chave(alvo)) === "1";
    } catch {
      /* sem armazenamento */
    }
    if (ligado) comecar();
    return () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      wakeRef.current?.release().catch(() => {});
    };
  }, [alvoId, comecar]);

  // A tela acesa cai quando a aba sai da frente; pede de novo ao voltar.
  useEffect(() => {
    const voltar = () => {
      if (ativo && document.visibilityState === "visible") manterTelaAcesa();
    };
    document.addEventListener("visibilitychange", voltar);
    return () => document.removeEventListener("visibilitychange", voltar);
  }, [ativo, manterTelaAcesa]);

  const hora = ultimo
    ? new Date(ultimo).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="mt-3 rounded-xl border border-foreground/[0.08] bg-secondary/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            {ativo && <span className="size-2 shrink-0 rounded-full bg-trajetto" />}
            {ativo ? "Mandando sua localização" : "Localização no mapa do cliente"}
          </p>
          <p className="text-xs text-muted-foreground">
            {ativo
              ? hora
                ? `Último envio às ${hora}. Deixe esta página aberta, com o celular no suporte.`
                : "Pegando o GPS..."
              : "O cliente vê a carreta no mapa do link de acompanhamento."}
          </p>
        </div>
        {ativo ? (
          <Button variant="outline" size="sm" onClick={() => parar(true)}>
            <MapPinOff className="size-4" /> Parar
          </Button>
        ) : (
          <Button variant="primary" size="sm" disabled={iniciando} onClick={comecar}>
            {iniciando ? <Loader2 className="size-4 animate-spin" /> : <MapPin className="size-4" />}
            Compartilhar localização
          </Button>
        )}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
        Se for fechar o navegador, mande também a localização em tempo real pelo WhatsApp do cliente:
        clipe, Localização, Compartilhar localização em tempo real.
      </p>
      {erro && <p className="mt-2 text-xs text-destructive">{erro}</p>}
    </div>
  );
}
