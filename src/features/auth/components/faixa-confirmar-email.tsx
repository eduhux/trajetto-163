"use client";

import { useEffect, useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import {
  emailEstaConfirmado,
  enviarConfirmacaoEmail,
} from "@/features/auth/services/verificacao-email";

/** Faixa no topo das paginas internas enquanto o e-mail nao for confirmado. */
export function FaixaConfirmarEmail() {
  const [pendente, setPendente] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [status, setStatus] = useState<"livre" | "enviando" | "enviado" | "conferindo" | "ainda-nao" | "erro">("livre");

  useEffect(() => {
    const user = auth.currentUser;
    if (!user || user.emailVerified) return;
    setEmail(user.email);
    // Pode ter confirmado em outra aba ou no celular: confere uma vez ao abrir.
    emailEstaConfirmado().then((ok) => setPendente(!ok));
  }, []);

  if (!pendente) return null;

  async function reenviar() {
    const user = auth.currentUser;
    if (!user) return;
    setStatus("enviando");
    try {
      await enviarConfirmacaoEmail(user);
      setStatus("enviado");
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      setStatus(code.includes("too-many-requests") ? "enviado" : "erro");
    }
  }

  async function jaConfirmei() {
    setStatus("conferindo");
    const ok = await emailEstaConfirmado();
    if (ok) setPendente(false);
    else setStatus("ainda-nao");
  }

  const ocupado = status === "enviando" || status === "conferindo";

  return (
    <div className="border-b border-rodovia/40 bg-rodovia/15">
      <div className="container flex flex-col gap-3 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 leading-relaxed">
          <MailCheck className="mt-0.5 size-4 shrink-0 text-rodovia-500" />
          <span>
            <strong className="font-medium">Confirme seu e-mail</strong> para publicar fretes e
            conversar. Enviamos um link para {email ?? "o seu e-mail"}.
            {status === "enviado" && " Novo link enviado, confira também o spam."}
            {status === "ainda-nao" && " Ainda não aparece como confirmado. Abra o link do e-mail e tente de novo."}
            {status === "erro" && " Não foi possível reenviar agora. Tente em alguns minutos."}
          </span>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={reenviar}
            disabled={ocupado || status === "enviado"}
            className="rounded-md border border-foreground/15 bg-background px-3 py-1.5 font-medium transition-colors hover:bg-secondary disabled:opacity-50"
          >
            {status === "enviando" ? <Loader2 className="size-4 animate-spin" /> : "Reenviar e-mail"}
          </button>
          <button
            type="button"
            onClick={jaConfirmei}
            disabled={ocupado}
            className="rounded-md bg-trajetto px-3 py-1.5 font-medium text-white transition-colors hover:bg-trajetto-500 disabled:opacity-50"
          >
            {status === "conferindo" ? <Loader2 className="size-4 animate-spin" /> : "Já confirmei"}
          </button>
        </div>
      </div>
    </div>
  );
}
