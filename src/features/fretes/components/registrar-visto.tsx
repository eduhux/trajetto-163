"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { registrarVistos } from "@/features/fretes/lib/vistos";

/** Conta a visita na página do frete quando quem abre tem conta. */
export function RegistrarVisto({ freteId }: { freteId: string }) {
  useEffect(() => onAuthStateChanged(auth, (u) => u && registrarVistos([freteId])), [freteId]);
  return null;
}
