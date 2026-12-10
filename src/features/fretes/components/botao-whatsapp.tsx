"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { FreteDoc } from "@/types";

/** Ícone do WhatsApp (traço simples, no tamanho dos ícones do site). */
export function IconeWhatsapp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.9 9.9 0 1 0 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.07.89.9-2.99-.2-.31a8.22 8.22 0 1 1 6.86 3.74Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06a6.73 6.73 0 0 1-3.32-2.9c-.25-.43.25-.4.71-1.33.08-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.41-.56-.42h-.48a.92.92 0 0 0-.66.31 2.78 2.78 0 0 0-.87 2.07 4.83 4.83 0 0 0 1.01 2.56 11.04 11.04 0 0 0 4.22 3.73c1.57.68 2.19.74 2.98.62a2.54 2.54 0 0 0 1.67-1.18 2.07 2.07 0 0 0 .14-1.18c-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  );
}

/**
 * Motorista chama quem anunciou direto no WhatsApp. O site registra o
 * interesse, para o anunciante poder fechar o frete com ele depois.
 */
export function BotaoWhatsapp({ frete }: { frete: FreteDoc }) {
  const { perfil } = useAuth();
  const [abrindo, setAbrindo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  if (!perfil || perfil.uid === frete.clienteUid || frete.status !== "ativo") return null;

  async function abrir() {
    const user = auth.currentUser;
    if (!user) return;
    setAbrindo(true);
    setAviso(null);
    // Abre a aba já no clique, para o navegador não bloquear como pop-up.
    const janela = window.open("", "_blank");
    try {
      const res = await fetch("/api/contato", {
        method: "POST",
        headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ freteId: frete.id }),
      });
      const d = (await res.json().catch(() => ({}))) as { link?: string; erro?: string };
      if (!res.ok || !d.link) throw new Error(d.erro ?? "Não foi possível abrir o WhatsApp.");
      if (janela) janela.location.href = d.link;
      else window.location.href = d.link;
    } catch (e) {
      janela?.close();
      setAviso(e instanceof Error ? e.message : "Falha.");
    } finally {
      setAbrindo(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1.5">
      <Button
        variant="outline"
        size="sm"
        onClick={abrir}
        disabled={abrindo}
        className="border-[#1f9d55]/40 text-[#157a41] hover:bg-[#1f9d55]/10"
      >
        {abrindo ? <Loader2 className="size-4 animate-spin" /> : <IconeWhatsapp className="size-4" />}
        WhatsApp
      </Button>
      {aviso && <span className="max-w-[16rem] text-right text-xs leading-snug text-destructive">{aviso}</span>}
    </span>
  );
}
