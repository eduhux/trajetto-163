"use client";

import { auth } from "@/lib/firebase/client";

const CHAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function paraBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const bruto = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

export type EstadoPush = "indisponivel" | "bloqueado" | "desligado" | "ligado";

/** Este navegador aceita notificação? Está ligada? */
export async function estadoPush(): Promise<EstadoPush> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window) || !CHAVE) {
    return "indisponivel";
  }
  if (Notification.permission === "denied") return "bloqueado";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  return sub ? "ligado" : "desligado";
}

async function token() {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  return u.getIdToken();
}

/** Pede permissão e liga os avisos neste aparelho. */
export async function ligarPush(): Promise<EstadoPush> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "bloqueado" : "desligado";
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: paraBytes(CHAVE) }));
  const res = await fetch("/api/push", {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ inscricao: sub.toJSON() }),
  });
  if (!res.ok) throw new Error("Não foi possível ligar os avisos.");
  return "ligado";
}

export async function desligarPush(): Promise<EstadoPush> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await fetch(`/api/push?endpoint=${encodeURIComponent(sub.endpoint)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${await token()}` },
    }).catch(() => {});
    await sub.unsubscribe();
  }
  return "desligado";
}
