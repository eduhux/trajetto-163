"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { CONTORNO_MS, CONTORNO_SP } from "@/components/landing/mapa-dados";

/* ------------------------------------------------------------------ */
/* Mapa: o trajeto Campo Grande → Campinas se desenha e o caminhão anda */
/* ------------------------------------------------------------------ */

// Pontos reais da BR-262/SP-300 no mesmo desenho do mapa do corredor.
const TRAJETO: [number, number][] = [
  [261.8, 264.5],
  [383.4, 264.2],
  [465.2, 289.6],
  [480.0, 295.8],
  [487.6, 297.8],
  [552.8, 321.1],
  [578.0, 336.5],
  [600.5, 355.7],
  [646.7, 404.3],
  [683.4, 402.0],
  [746.7, 434.8],
  [787.1, 447.6],
];

const D_TRAJETO = TRAJETO.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");

/** Praças de pedágio (posição aproximada ao longo do trecho paulista). */
const PEDAGIOS: [number, number][] = [
  [520, 309],
  [565, 329],
  [592, 349],
  [624, 380],
  [665, 403],
  [715, 418],
  [765, 440],
];

const DURACAO_DESENHO = 2.6;
const CURVA = [0.45, 0, 0.2, 1] as const;

// Comprimento acumulado de cada trecho, para achar o ponto em qualquer fração da rota.
const ACUMULADO = TRAJETO.reduce<number[]>((acc, p, i) => {
  if (i === 0) return [0];
  const a = TRAJETO[i - 1];
  acc.push(acc[i - 1] + Math.hypot(p[0] - a[0], p[1] - a[1]));
  return acc;
}, []);
const TOTAL = ACUMULADO[ACUMULADO.length - 1];

function pontoNaRota(t: number): [number, number] {
  const alvo = Math.min(Math.max(t, 0), 1) * TOTAL;
  let i = 1;
  while (i < ACUMULADO.length - 1 && ACUMULADO[i] < alvo) i++;
  const a = TRAJETO[i - 1];
  const b = TRAJETO[i];
  const trecho = ACUMULADO[i] - ACUMULADO[i - 1] || 1;
  const f = (alvo - ACUMULADO[i - 1]) / trecho;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

export function MiniMapaAnimado() {
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { margin: "-60px" });
  const reduzir = useReducedMotion();
  const [volta, setVolta] = useState(0);

  // Repete a animação enquanto o mapa está na tela.
  useEffect(() => {
    if (!visivel || reduzir) return;
    const t = setInterval(() => setVolta((v) => v + 1), 7000);
    return () => clearInterval(t);
  }, [visivel, reduzir]);

  const animar = visivel && !reduzir;

  // Caminhão: anda junto com a linha que se desenha.
  const progresso = useMotionValue(reduzir ? 1 : 0);
  const cx = useTransform(progresso, (t) => pontoNaRota(t)[0]);
  const cy = useTransform(progresso, (t) => pontoNaRota(t)[1]);
  useEffect(() => {
    if (!animar) return;
    progresso.set(0);
    const c = animate(progresso, 1, { duration: DURACAO_DESENHO, ease: CURVA });
    return () => c.stop();
  }, [animar, volta, progresso]);

  return (
    <div ref={ref} className="relative h-52 overflow-hidden rounded-2xl bg-[#e4e1d8] sm:h-full sm:min-h-[210px]">
      <svg viewBox="195 205 660 300" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
        {/* Estados */}
        <path d={CONTORNO_MS} fill="#f4f2ec" stroke="#c9c4b6" strokeWidth="1.5" />
        <path d={CONTORNO_SP} fill="#fbfaf6" stroke="#c9c4b6" strokeWidth="1.5" />
        <text x="250" y="330" fontSize="16" fill="#1f2421" opacity="0.35" fontFamily="var(--font-mono, monospace)">MS</text>
        <text x="690" y="460" fontSize="16" fill="#1f2421" opacity="0.35" fontFamily="var(--font-mono, monospace)">SP</text>

        {/* Sombra da rota */}
        <path d={D_TRAJETO} fill="none" stroke="#1f2421" strokeOpacity="0.12" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

        {/* Rota que se desenha */}
        <motion.path
          key={`rota-${volta}`}
          d={D_TRAJETO}
          fill="none"
          stroke="#0b6b3a"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: animar ? 0 : 1 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: animar ? DURACAO_DESENHO : 0, ease: CURVA }}
        />

        {/* Pedágios aparecem conforme a rota passa */}
        {PEDAGIOS.map(([x, y], i) => {
          const atraso = ((x - 261.8) / (787.1 - 261.8)) * DURACAO_DESENHO;
          return (
            <motion.circle
              key={`p-${volta}-${i}`}
              cx={x}
              cy={y}
              r="6"
              fill="#e8a317"
              stroke="#fff"
              strokeWidth="2.5"
              initial={{ scale: animar ? 0 : 1, opacity: animar ? 0 : 1 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: animar ? atraso : 0, type: "spring", stiffness: 500, damping: 18 }}
              style={{ transformOrigin: `${x}px ${y}px` }}
            />
          );
        })}

        {/* Origem e destino */}
        <circle cx="261.8" cy="264.5" r="9" fill="#0b6b3a" stroke="#fff" strokeWidth="3.5" />
        <circle cx="787.1" cy="447.6" r="9" fill="#fff" stroke="#1f2421" strokeWidth="3.5" />
        <text x="261.8" y="245" textAnchor="middle" fontSize="15" fontWeight="600" fill="#1f2421">Campo Grande</text>
        <text x="787.1" y="476" textAnchor="middle" fontSize="15" fontWeight="600" fill="#1f2421">Campinas</text>

        {/* Caminhão andando pela rota */}
        <motion.circle cx={cx} cy={cy} r="7" fill="#1f2421" stroke="#4cc488" strokeWidth="3" />
      </svg>

      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-carbon-900 px-2.5 py-1 font-mono text-[11px] text-white shadow">930 km</span>
        <span className="rounded-full bg-rodovia-300 px-2.5 py-1 text-[11px] font-medium text-[#3b2800] shadow">
          14 pedágios
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chat: a conversa acontece na frente da pessoa                        */
/* ------------------------------------------------------------------ */

const CONVERSA: { meu: boolean; texto: string }[] = [
  { meu: false, texto: "Boa tarde! Vi o frete Cajamar → Campo Grande. Consigo carregar dia 18 cedo." },
  { meu: true, texto: "Fechado. Descarga com hora marcada em Campo Grande, tudo bem?" },
  { meu: false, texto: "Tudo certo. Pode mandar a nota por aqui." },
  { meu: true, texto: "Combinado, R$ 12.000 direto com você." },
];

export function MiniChatAnimado() {
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { margin: "-60px" });
  const reduzir = useReducedMotion();
  const [mostradas, setMostradas] = useState(0);
  const [digitando, setDigitando] = useState(false);

  useEffect(() => {
    if (reduzir) {
      setMostradas(CONVERSA.length);
      return;
    }
    if (!visivel) return;

    let cancelado = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const espera = (ms: number) =>
      new Promise<void>((r) => {
        timers.push(setTimeout(r, ms));
      });

    (async () => {
      while (!cancelado) {
        setMostradas(0);
        await espera(500);
        for (let i = 0; i < CONVERSA.length && !cancelado; i++) {
          setDigitando(true);
          await espera(1100);
          if (cancelado) return;
          setDigitando(false);
          setMostradas(i + 1);
          await espera(900);
        }
        await espera(3500);
      }
    })();

    return () => {
      cancelado = true;
      timers.forEach(clearTimeout);
    };
  }, [visivel, reduzir]);

  const proxima = CONVERSA[mostradas];

  return (
    <div ref={ref} className="flex h-[232px] w-full max-w-[300px] flex-col justify-end gap-2 overflow-hidden">
      <AnimatePresence initial={false}>
        {CONVERSA.slice(0, mostradas).map((m) => (
          <motion.div
            key={m.texto}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={
              m.meu
                ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-trajetto px-3 py-2 text-xs text-white shadow-sm"
                : "max-w-[85%] rounded-2xl rounded-bl-md border border-foreground/10 bg-card px-3 py-2 text-xs shadow-sm"
            }
          >
            {m.texto}
          </motion.div>
        ))}
        {digitando && proxima && (
          <motion.div
            key="digitando"
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={
              proxima.meu
                ? "ml-auto flex gap-1 rounded-2xl rounded-br-md bg-trajetto/80 px-3 py-2.5"
                : "flex w-fit gap-1 rounded-2xl rounded-bl-md border border-foreground/10 bg-card px-3 py-2.5"
            }
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className={proxima.meu ? "size-1.5 rounded-full bg-white" : "size-1.5 rounded-full bg-muted-foreground"}
                animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Alerta de frete na rota: avisos chegam na tela do celular           */
/* ------------------------------------------------------------------ */

const AVISOS_ROTA = [
  { rota: "Campinas → Campo Grande", detalhe: "Paletes · R$ 11.400" },
  { rota: "Cajamar → Dourados", detalhe: "Eletros · R$ 9.800" },
  { rota: "Campinas → Campo Grande", detalhe: "Fertilizante · R$ 12.000" },
];
const QUANDO = ["agora", "4 min", "11 min"];

/** Notificações de frete na rota caindo na tela, em loop. */
export function MiniAlertaAnimado() {
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { margin: "-60px" });
  const reduzir = useReducedMotion();
  const [qtd, setQtd] = useState(0);

  useEffect(() => {
    if (reduzir) {
      setQtd(AVISOS_ROTA.length);
      return;
    }
    if (!visivel) return;
    let n = 0;
    setQtd(0);
    const t = setInterval(() => {
      n = n >= AVISOS_ROTA.length + 2 ? 0 : n + 1;
      setQtd(Math.min(n, AVISOS_ROTA.length));
    }, 1400);
    return () => clearInterval(t);
  }, [visivel, reduzir]);

  // O mais novo fica em cima.
  const lista = AVISOS_ROTA.slice(0, qtd).reverse();

  return (
    <div ref={ref} className="grid w-full max-w-[620px] items-center gap-4 sm:grid-cols-[1fr_1.15fr]">
      <div className="space-y-2">
        <p className="text-[11px] font-medium text-muted-foreground">Minhas rotas</p>
        {[
          ["Campinas", "SP", "Campo Grande", "MS"],
          ["Qualquer cidade", "SP", "Dourados", "MS"],
        ].map(([a, ua, b, ub]) => (
          <div key={a + b} className="flex items-center gap-1.5 rounded-xl border border-foreground/10 bg-card px-3 py-2 text-[12px]">
            <span className="truncate">{a}</span>
            <span className="font-mono text-[9px] text-muted-foreground">{ua}</span>
            <span className="text-trajetto">→</span>
            <span className="truncate">{b}</span>
            <span className="font-mono text-[9px] text-muted-foreground">{ub}</span>
          </div>
        ))}
        <p className="inline-flex items-center gap-1.5 rounded-full bg-trajetto/10 px-2.5 py-1 text-[11px] font-medium text-trajetto">
          <span className="size-1.5 rounded-full bg-trajetto" /> Avisos no celular ligados
        </p>
      </div>

      <div className="relative h-[232px] overflow-hidden rounded-[22px] border border-foreground/10 bg-carbon-900 p-2.5">
        <p className="mb-2 text-center font-mono text-[10px] text-white/40">09:41</p>
        <div className="space-y-1.5">
          <AnimatePresence initial={false}>
            {lista.map((a, pos) => (
              <motion.div
                key={a.detalhe}
                layout
                initial={{ opacity: 0, y: -18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="rounded-xl bg-white/[0.08] px-2.5 py-2 text-white backdrop-blur"
              >
                <p className="flex items-center justify-between text-[9px] text-white/50">
                  <span>TRAJJETO 163</span>
                  <span>{QUANDO[pos]}</span>
                </p>
                <p className="mt-0.5 truncate text-[11.5px] font-medium">Frete na sua rota: {a.rota}</p>
                <p className="truncate text-[10.5px] text-white/60">{a.detalhe}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Acompanhamento da entrega: as etapas vão sendo marcadas             */
/* ------------------------------------------------------------------ */

const ETAPAS_DEMO = [
  { rotulo: "Carregado", hora: "09/12 07:40" },
  { rotulo: "Em viagem", hora: "09/12 08:15" },
  { rotulo: "Entregue", hora: "10/12 06:50" },
];

export function MiniEntregaAnimada() {
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { margin: "-60px" });
  const reduzir = useReducedMotion();
  const [feitas, setFeitas] = useState(0);

  useEffect(() => {
    if (reduzir) {
      setFeitas(3);
      return;
    }
    if (!visivel) return;
    let n = 0;
    setFeitas(0);
    const t = setInterval(() => {
      n = n >= 5 ? 0 : n + 1;
      setFeitas(Math.min(n, 3));
    }, 1300);
    return () => clearInterval(t);
  }, [visivel, reduzir]);

  return (
    <div ref={ref} className="w-full max-w-[280px] rounded-2xl border border-foreground/10 bg-card p-4">
      <p className="text-[11px] text-muted-foreground">Situação agora</p>
      <p className="mt-0.5 font-display text-lg font-medium">
        {feitas === 0 ? "Aguardando coleta" : ETAPAS_DEMO[feitas - 1].rotulo}
      </p>
      <ol className="mt-3">
        {ETAPAS_DEMO.map((e, i) => {
          const feito = i < feitas;
          return (
            <li key={e.rotulo} className="relative flex gap-2.5 pb-3 last:pb-0">
              {i < ETAPAS_DEMO.length - 1 && (
                <span
                  className={`absolute left-[9px] top-5 h-[calc(100%-1rem)] w-px transition-colors duration-500 ${feito ? "bg-trajetto/60" : "bg-foreground/10"}`}
                />
              )}
              <span
                className={`relative flex size-[19px] shrink-0 items-center justify-center rounded-full border text-[9px] transition-colors duration-500 ${feito ? "border-trajetto bg-trajetto text-white" : "border-foreground/20 bg-card text-muted-foreground"}`}
              >
                {feito ? "✓" : i + 1}
              </span>
              <span className="leading-tight">
                <span className={`block text-[12px] ${feito ? "font-medium" : "text-muted-foreground"}`}>{e.rotulo}</span>
                <span className={`block font-mono text-[10px] text-muted-foreground transition-opacity ${feito ? "opacity-100" : "opacity-0"}`}>
                  {e.hora}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 rounded-lg bg-secondary px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground">
        trajetto-163.vercel.app/acompanhar/…
      </p>
    </div>
  );
}
