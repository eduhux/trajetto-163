"use client";

import { sendEmailVerification, type User } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

/** Mensagem padrao quando uma acao depende do e-mail confirmado. */
export const AVISO_EMAIL_NAO_CONFIRMADO =
  "Confirme seu e-mail para publicar fretes e conversar. Use o link que enviamos para a sua caixa de entrada.";

/** Envia o e-mail com o link de confirmacao, em portugues. */
export async function enviarConfirmacaoEmail(user: User) {
  auth.languageCode = "pt-BR";
  try {
    // Depois de confirmar, o link traz a pessoa de volta ao painel.
    await sendEmailVerification(user, { url: `${window.location.origin}/painel` });
  } catch (e) {
    // Se o endereco de retorno nao for aceito pelo Firebase, envia sem ele.
    const code = (e as { code?: string }).code ?? "";
    if (code.includes("continue-uri") || code.includes("unauthorized-domain")) {
      await sendEmailVerification(user);
      return;
    }
    throw e;
  }
}

/**
 * Confere com o Firebase se o e-mail ja foi confirmado. Quando foi, renova o
 * token de acesso, para o servidor e as regras do banco enxergarem a confirmacao.
 */
export async function emailEstaConfirmado(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  if (!user.emailVerified) {
    await user.reload().catch(() => undefined);
  }
  const atual = auth.currentUser;
  if (!atual?.emailVerified) return false;
  await atual.getIdToken(true).catch(() => undefined);
  return true;
}
