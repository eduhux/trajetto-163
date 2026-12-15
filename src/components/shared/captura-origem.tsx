"use client";

import { useEffect } from "react";
import { registrarOrigem } from "@/lib/origem/origem";

/** Guarda a origem da visita (?origem=instagram) para o cadastro. */
export function CapturaOrigem() {
  useEffect(registrarOrigem, []);
  return null;
}
