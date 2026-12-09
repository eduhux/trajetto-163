"use client";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  CIDADES,
  CONTORNOS,
  EIXOS,
  ESTADOS_VIZINHOS,
  KM_POR_PX,
  MAPA_ALTURA,
  MAPA_LARGURA,
  MUNICIPIOS,
} from "./mapa-regiao";

const VERDE = "#0b6b3a";
const AMBAR = "#c98a0c";
const GRAFITE = "#1f2421";

function linha(pts: [number, number][]) {
  return "M" + pts.map(([x, y]) => `${x} ${y}`).join("L");
}

function comprimento(pts: [number, number][]) {
  let t = 0;
  for (let i = 1; i < pts.length; i++) {
    t += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return t;
}

/** Barra de escala de 100 km, calculada a partir da projecao real */
const ESCALA_PX = Math.round(100 / KM_POR_PX);

/**
 * Mapa geografico real de MS, MT, SP e MG: contornos dos estados, a sede de
 * cada um dos 1.719 municipios e os principais eixos rodoviarios, com cargas
 * circulando nos dois sentidos.
 */
export function MapaCorredor() {
  const reduzido = usePrefersReducedMotion();

  return (
    <svg
      viewBox={`0 0 ${MAPA_LARGURA} ${MAPA_ALTURA}`}
      className="mapa-corredor h-auto w-full"
      role="img"
      aria-label="Mapa de Mato Grosso do Sul, Mato Grosso, São Paulo e Minas Gerais com os 1.719 municípios e os principais eixos rodoviários"
    >
      {/* Fundo e estados vizinhos, como num mapa impresso */}
      <rect width={MAPA_LARGURA} height={MAPA_ALTURA} fill="#ebe7dc" />
      <path d={ESTADOS_VIZINHOS} fill="#e2ddd0" stroke="#cdc7b8" strokeWidth={1} />

      {/* Os quatro estados atendidos */}
      {CONTORNOS.map((c) => (
        <path key={c.uf} d={c.d} fill="#fbfaf6" stroke={GRAFITE} strokeOpacity={0.45} strokeWidth={1.2} />
      ))}

      {/* Nome dos estados */}
      {CONTORNOS.map((c) => (
        <text
          key={`nome-${c.uf}`}
          x={c.rotulo[0]}
          y={c.rotulo[1]}
          textAnchor="middle"
          className="font-display"
          fontSize={c.uf === "MS" ? 18 : 22}
          fill={GRAFITE}
          fillOpacity={0.22}
        >
          {c.nome}
        </text>
      ))}

      {/* Os 1.719 municipios */}
      <g fill={GRAFITE} fillOpacity={0.28}>
        {MUNICIPIOS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.3} />
        ))}
      </g>

      {/* Eixos rodoviarios */}
      {EIXOS.map((e) => (
        <g key={e.nome}>
          <path d={linha(e.pontos)} fill="none" stroke="#fbfaf6" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
          <path d={linha(e.pontos)} fill="none" stroke={VERDE} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}

      {/* Escudos das rodovias */}
      {EIXOS.map((e) => {
        // Escudo no meio de um trecho, nunca em cima de uma cidade.
        const k = e.nome === "BR-262" ? 1 : Math.max(0, Math.floor(e.pontos.length / 2) - 1);
        const [a, b] = [e.pontos[k], e.pontos[k + 1] ?? e.pontos[k]];
        const [x, y] = [(a[0] + b[0]) / 2 + 18, (a[1] + b[1]) / 2 + 14];
        return (
          <g key={`escudo-${e.nome}`} transform={`translate(${x - 17} ${y - 26})`}>
            <rect width={34} height={16} rx={3} fill={VERDE} />
            <text x={17} y={11.5} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#fff" className="font-mono">
              {e.nome.replace("BR-", "")}
            </text>
          </g>
        );
      })}

      {/* Cargas circulando */}
      {!reduzido &&
        EIXOS.map((e, i) => {
          const ida = linha(e.pontos);
          const volta = linha([...e.pontos].reverse());
          const dur = Math.max(7, comprimento(e.pontos) / 55);
          return (
            <g key={`carga-${e.nome}`}>
              {[0, 0.5].map((atraso) => (
                <circle key={`i${atraso}`} r={3.6} fill={AMBAR} stroke="#fff" strokeWidth={1.5}>
                  <animateMotion dur={`${dur}s`} begin={`${-dur * (atraso + i * 0.13)}s`} repeatCount="indefinite" path={ida} />
                </circle>
              ))}
              <circle r={3.6} fill={VERDE} stroke="#fff" strokeWidth={1.5}>
                <animateMotion dur={`${dur * 1.15}s`} begin={`${-dur * 0.3}s`} repeatCount="indefinite" path={volta} />
              </circle>
            </g>
          );
        })}

      {/* Cidades de referencia */}
      {CIDADES.map((c) => (
        <g key={c.nome}>
          <circle cx={c.x} cy={c.y} r={c.polo ? 6 : 3.8} fill="#fff" stroke={GRAFITE} strokeWidth={c.polo ? 2.2 : 1.6} />
          {c.polo && <circle cx={c.x} cy={c.y} r={2.4} fill={GRAFITE} />}
          <text
            x={c.x + (c.polo ? 10 : 7)}
            y={c.y + 4}
            fontSize={c.polo ? 15 : 12}
            fontWeight={c.polo ? 600 : 500}
            fill={GRAFITE}
            stroke="#fbfaf6"
            strokeWidth={3.5}
            paintOrder="stroke"
            className={c.polo ? "rotulo-polo" : "rotulo-cidade"}
          >
            {c.nome === "Presidente Prudente" ? "Pres. Prudente" : c.nome}
          </text>
        </g>
      ))}

      {/* Escala e norte, como em carta rodoviaria */}
      <g transform={`translate(32 ${MAPA_ALTURA - 40})`} className="font-mono" fill={GRAFITE}>
        <rect width={ESCALA_PX / 2} height={5} fill={GRAFITE} />
        <rect x={ESCALA_PX / 2} width={ESCALA_PX / 2} height={5} fill="#fff" stroke={GRAFITE} strokeWidth={1} />
        <text y={-6} fontSize={11} fillOpacity={0.7}>0</text>
        <text x={ESCALA_PX} y={-6} fontSize={11} textAnchor="middle" fillOpacity={0.7}>100 km</text>
      </g>
      <g transform={`translate(${MAPA_LARGURA - 44} 40)`} fill={GRAFITE}>
        <path d="M0 -18 L7 6 L0 1 L-7 6 Z" />
        <text y={22} fontSize={12} textAnchor="middle" fontWeight={600} className="font-mono">N</text>
      </g>
    </svg>
  );
}
