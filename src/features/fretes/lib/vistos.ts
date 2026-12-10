"use client";

import { auth } from "@/lib/firebase/client";

const CHAVE = "trajjeto:vistos";
let fila = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

function jaVistos(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(CHAVE) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

function guardar(ids: string[]) {
  try {
    const s = jaVistos();
    ids.forEach((i) => s.add(i));
    sessionStorage.setItem(CHAVE, JSON.stringify([...s].slice(-500)));
  } catch {
    // Sem armazenamento: conta de novo na próxima sessão, sem problema.
  }
}

async function enviar() {
  timer = null;
  const ids = [...fila];
  fila = new Set();
  const user = auth.currentUser;
  if (!user || !ids.length) return;
  guardar(ids);
  for (let i = 0; i < ids.length; i += 30) {
    await fetch("/api/fretes/vistos", {
      method: "POST",
      headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ids: ids.slice(i, i + 30) }),
      keepalive: true,
    }).catch(() => {});
  }
}

/** Marca fretes como vistos (uma vez por sessão do navegador). */
export function registrarVistos(ids: string[]) {
  if (typeof window === "undefined") return;
  const vistos = jaVistos();
  ids.filter((id) => !vistos.has(id)).forEach((id) => fila.add(id));
  if (fila.size && !timer) timer = setTimeout(() => void enviar(), 1500);
}
