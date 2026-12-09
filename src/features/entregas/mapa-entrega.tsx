"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as MapaLeaflet, LayerGroup } from "leaflet";
import type { Rastreio } from "@/lib/entregas/acompanhar";

const ATUALIZA_MS = 30_000;
const PARADO_MS = 10 * 60_000;

function haQuanto(ms: number) {
  const min = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  return `há ${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

/**
 * Mapa do link público: mostra a carreta no último ponto que o celular do
 * motorista mandou e o trajeto feito. Pergunta a posição a cada 30 segundos.
 */
export function MapaEntrega({ id, token, inicial }: { id: string; token: string; inicial: Rastreio }) {
  const [r, setR] = useState<Rastreio>(inicial);
  const [, setTique] = useState(0);
  const [pronto, setPronto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<MapaLeaflet | null>(null);
  const camadaRef = useRef<LayerGroup | null>(null);
  const enquadrouRef = useRef(false);

  // Busca a posição nova de tempos em tempos (e quando a aba volta para a frente).
  useEffect(() => {
    let vivo = true;
    const buscar = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/acompanhar?id=${encodeURIComponent(id)}&t=${encodeURIComponent(token)}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((d: Rastreio | null) => {
          if (vivo && d) setR(d);
        })
        .catch(() => {});
    };
    const t = setInterval(buscar, ATUALIZA_MS);
    const relogio = setInterval(() => setTique((x) => x + 1), 30_000);
    document.addEventListener("visibilitychange", buscar);
    return () => {
      vivo = false;
      clearInterval(t);
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", buscar);
    };
  }, [id, token]);

  // Cria o mapa uma vez.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelado || !ref.current || mapaRef.current) return;
      const mapa = L.map(ref.current, { zoomControl: true, scrollWheelZoom: false });
      mapa.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        className: "mapa-rota-tiles",
      }).addTo(mapa);
      camadaRef.current = L.layerGroup().addTo(mapa);
      mapa.setView([-20.5, -52], 5);
      mapaRef.current = mapa;
      setPronto(true);
    })();
    return () => {
      cancelado = true;
      mapaRef.current?.remove();
      mapaRef.current = null;
    };
  }, []);

  // Redesenha origem, destino, trajeto e carreta a cada atualização.
  useEffect(() => {
    (async () => {
      const mapa = mapaRef.current;
      const camada = camadaRef.current;
      if (!mapa || !camada) return;
      const L = (await import("leaflet")).default;
      camada.clearLayers();
      const pontos: [number, number][] = [];

      if (r.origem) {
        L.circleMarker(r.origem, { radius: 6, color: "#1f2421", weight: 3, fillColor: "#ffffff", fillOpacity: 1 })
          .bindTooltip("Origem", { direction: "top", offset: [0, -6] })
          .addTo(camada);
        pontos.push(r.origem);
      }
      if (r.destino) {
        L.circleMarker(r.destino, { radius: 7, color: "#ffffff", weight: 3, fillColor: "#1f2421", fillOpacity: 1 })
          .bindTooltip("Destino", { direction: "top", offset: [0, -6] })
          .addTo(camada);
        pontos.push(r.destino);
      }
      if (r.trilha.length > 1) {
        L.polyline(r.trilha, { color: "#0b6b3a", weight: 4, opacity: 0.85 }).addTo(camada);
      }
      if (r.posicao) {
        const p: [number, number] = [r.posicao.lat, r.posicao.lon];
        const icone = L.divIcon({
          className: "",
          html: '<span class="marcador-carreta"><span></span></span>',
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker(p, { icon: icone, keyboard: false })
          .bindTooltip("Carreta", { direction: "top", offset: [0, -12] })
          .addTo(camada);
        pontos.push(p);
      }

      if (!enquadrouRef.current && pontos.length) {
        enquadrouRef.current = true;
        if (pontos.length === 1) mapa.setView(pontos[0], 9);
        else mapa.fitBounds(L.latLngBounds(pontos), { padding: [32, 32] });
      }
    })();
  }, [r, pronto]);

  const parado = r.posicao ? Date.now() - r.posicao.em > PARADO_MS : false;

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative h-[320px] md:h-[380px]">
        <div ref={ref} className="mapa-rota h-full w-full" aria-label="Mapa da entrega" />
      </div>
      <div className="border-t border-border px-5 py-4">
        {r.posicao ? (
          <>
            <p className="flex items-center gap-2 text-sm font-medium">
              <span className={parado ? "size-2 rounded-full bg-muted-foreground" : "size-2 rounded-full bg-trajetto"} />
              Posição atualizada {haQuanto(r.posicao.em)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {parado
                ? "O celular do motorista parou de enviar. A carreta pode estar parada ou com a página fechada; a posição volta quando ele abrir o Trajjeto de novo."
                : "O mapa se atualiza sozinho a cada 30 segundos."}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {r.etapas.entregue
              ? "Carga entregue."
              : "O motorista ainda não ligou a localização. Assim que ligar, a carreta aparece no mapa."}
          </p>
        )}
      </div>
    </div>
  );
}
