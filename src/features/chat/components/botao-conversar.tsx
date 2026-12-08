"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { iniciarConversa } from "@/features/chat/services/chat-service";
import {
  AVISO_EMAIL_NAO_CONFIRMADO,
  emailEstaConfirmado,
} from "@/features/auth/services/verificacao-email";
import type { FreteDoc } from "@/types";

export function BotaoConversar({ frete }: { frete: FreteDoc }) {
  const router = useRouter();
  const { perfil } = useAuth();
  const [carregando, setCarregando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // O dono do frete nao conversa consigo mesmo.
  if (!perfil || perfil.uid === frete.clienteUid) return null;

  async function abrir() {
    if (!perfil) return;
    setCarregando(true);
    setAviso(null);
    try {
      if (!(await emailEstaConfirmado())) {
        setAviso(AVISO_EMAIL_NAO_CONFIRMADO);
        setCarregando(false);
        return;
      }
      const id = await iniciarConversa(frete, perfil);
      router.push(`/mensagens/${id}`);
    } catch (e) {
      console.error("Falha ao abrir conversa:", e);
      setCarregando(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1.5">
    <Button variant="primary" size="sm" onClick={abrir} disabled={carregando}>
      {carregando ? (
        <Loader2 className="animate-spin" />
      ) : (
        <MessageSquare className="size-4" />
      )}
      Conversar
    </Button>
      {aviso && (
        <span className="max-w-[16rem] text-right text-xs leading-snug text-destructive">{aviso}</span>
      )}
    </span>
  );
}
