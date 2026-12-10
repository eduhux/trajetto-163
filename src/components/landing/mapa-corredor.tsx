"use client";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  CIDADES,
  CONTORNOS,
  EIXOS,
  FUNDO_MAPA,
  KM_POR_PX,
  MAPA_ALTURA,
  MAPA_LARGURA,
  TOTAL_MUNICIPIOS,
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

/** Barra de escala de 500 km, calculada a partir da projecao real */
const ESCALA_KM = 500;
const ESCALA_PX = Math.round(ESCALA_KM / KM_POR_PX);

/**
 * Mapa geografico real do Brasil: contornos dos estados, a sede de cada
 * municipio (no fundo, em public/mapa-brasil.svg) e os principais eixos
 * rodoviarios, com cargas circulando nos dois sentidos.
 */
export function MapaCorredor() {
  const reduzido = usePrefersReducedMotion();

  return (
    <svg
      viewBox={`0 0 ${MAPA_LARGURA} ${MAPA_ALTURA}`}
      className="mapa-corredor h-auto w-full"
      role="img"
      aria-label={`Mapa do Brasil com os ${TOTAL_MUNICIPIOS.toLocaleString("pt-BR")} municípios e os principais eixos rodoviários`}
    >
      {/* Estados e municípios: desenho fixo, carregado como imagem */}
      <image href={FUNDO_MAPA} x={0} y={0} width={MAPA_LARGURA} height={MAPA_ALTURA} />

      {/* Sigla dos estados */}
      {CONTORNOS.map((c) => (
        <text
          key={`uf-${c.uf}`}
          x={c.rotulo[0]}
          y={c.rotulo[1]}
          textAnchor="middle"
          className="font-mono"
          fontSize={["DF", "SE", "AL", "RN", "PB", "ES", "RJ"].includes(c.uf) ? 10 : 15}
          fontWeight={600}
          fill={GRAFITE}
          fillOpacity={0.3}
        >
          <title>{c.nome}</title>
          {c.uf}
        </text>
      ))}

      {/* Eixos rodoviarios */}
      {EIXOS.map((e) => (
        <g key={e.nome}>
          <path d={linha(e.pontos)} fill="none" stroke="#fbfaf6" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
          <path d={linha(e.pontos)} fill="none" stroke={VERDE} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}

      {/* Escudos das rodovias */}
      {EIXOS.map((e) => {
        // Escudo no meio do trecho mais longe das cidades com nome, para não cobrir rótulo.
        let k = 0;
        let melhor = -1;
        for (let i = 0; i < e.pontos.length - 1; i++) {
          const mx = (e.pontos[i][0] + e.pontos[i + 1][0]) / 2;
          const my = (e.pontos[i][1] + e.pontos[i + 1][1]) / 2;
          const d = Math.min(...CIDADES.map((c) => Math.hypot(c.x - mx, c.y - my)));
          if (d > melhor) {
            melhor = d;
            k = i;
          }
        }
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
          const dur = Math.max(9, comprimento(e.pontos) / 40);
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
            {c.nome}
          </text>
        </g>
      ))}

      {/* Escala e norte, como em carta rodoviaria */}
      <g transform={`translate(32 ${MAPA_ALTURA - 40})`} className="font-mono" fill={GRAFITE}>
        <rect width={ESCALA_PX / 2} height={5} fill={GRAFITE} />
        <rect x={ESCALA_PX / 2} width={ESCALA_PX / 2} height={5} fill="#fff" stroke={GRAFITE} strokeWidth={1} />
        <text y={-6} fontSize={11} fillOpacity={0.7}>0</text>
        <text x={ESCALA_PX} y={-6} fontSize={11} textAnchor="middle" fillOpacity={0.7}>{ESCALA_KM} km</text>
      </g>
      <g transform={`translate(${MAPA_LARGURA - 44} 40)`} fill={GRAFITE}>
        <path d="M0 -18 L7 6 L0 1 L-7 6 Z" />
        <text y={22} fontSize={12} textAnchor="middle" fontWeight={600} className="font-mono">N</text>
      </g>
    </svg>
  );
}
