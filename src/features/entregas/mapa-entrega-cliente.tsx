"use client";

import dynamic from "next/dynamic";

/** O Leaflet só roda no navegador; carrega o mapa depois da página. */
export const MapaEntregaCliente = dynamic(() => import("./mapa-entrega").then((m) => m.MapaEntrega), {
  ssr: false,
  loading: () => <div className="mt-6 h-[380px] animate-pulse rounded-2xl border border-border bg-card" />,
});
