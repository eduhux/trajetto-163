"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as MapaLeaflet } from "leaflet";

/**
 * Mapa com a rota desenhada. Usa o Leaflet com o mapa do OpenStreetMap
 * (gratuito, com o crédito obrigatório no canto).
 */
export function MapaRota({
  pontos,
  origem,
  destino,
}: {
  pontos: [number, number][];
  origem: [number, number];
  destino: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<MapaLeaflet | null>(null);

  useEffect(() => {
    let cancelado = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelado || !ref.current) return;

      mapaRef.current?.remove();
      const mapa = L.map(ref.current, {
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: true,
      });
      mapaRef.current = mapa;
      mapa.attributionControl.setPrefix(
        '<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>',
      );

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        className: "mapa-rota-tiles",
      }).addTo(mapa);

      // Sombra e linha da rota
      L.polyline(pontos, { color: "#1f2421", weight: 9, opacity: 0.18 }).addTo(mapa);
      const linha = L.polyline(pontos, { color: "#0b6b3a", weight: 4.5, opacity: 0.95 }).addTo(mapa);

      L.circleMarker(origem, {
        radius: 7,
        color: "#1f2421",
        weight: 3,
        fillColor: "#ffffff",
        fillOpacity: 1,
      })
        .bindTooltip("Origem", { direction: "top", offset: [0, -6] })
        .addTo(mapa);
      L.circleMarker(destino, {
        radius: 8,
        color: "#ffffff",
        weight: 3,
        fillColor: "#0b6b3a",
        fillOpacity: 1,
      })
        .bindTooltip("Destino", { direction: "top", offset: [0, -6] })
        .addTo(mapa);

      mapa.fitBounds(linha.getBounds(), { padding: [28, 28] });
    })();

    return () => {
      cancelado = true;
      mapaRef.current?.remove();
      mapaRef.current = null;
    };
  }, [pontos, origem, destino]);

  return <div ref={ref} className="mapa-rota h-full w-full" aria-label="Mapa da rota" />;
}
