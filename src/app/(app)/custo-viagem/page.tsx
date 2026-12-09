"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Clock, Loader2, Lock, MapPinned, Route, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { CidadeCombobox } from "@/features/fretes/components/cidade-combobox";
import { AbasCalculadoras } from "@/features/custos/abas-calculadoras";
import { isPremium } from "@/config/planos";
import {
  ANTT_FONTE,
  CONSUMO_PADRAO,
  DIESEL_REFERENCIA,
  EIXOS,
  TARIFA_MEDIA_POR_EIXO,
  TIPOS_CARGA,
  pisoAntt,
  type Eixos,
  type TipoCarga,
} from "@/config/custos-viagem";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import { decodificarPolyline } from "@/lib/rotas/polyline";
import type { PracaMapa } from "@/features/custos/mapa-rota";
import { lerValorDigitado } from "@/features/tributos/regime-salvo";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { EstadoUF } from "@/types";
import { ESTADOS } from "@/types";

const MapaRota = dynamic(() => import("@/features/custos/mapa-rota").then((m) => m.MapaRota), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-secondary" />,
});

interface Rota {
  km: number;
  horas: number;
  temPedagio: boolean;
  shape: string;
  pracas: PracaMapa[];
  pracasContadas: boolean;
  origem: [number, number];
  destino: [number, number];
}

const num = (v: number, casas = 0) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

function horasTexto(h: number) {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return mm ? `${hh}h${String(mm).padStart(2, "0")}` : `${hh}h`;
}

export default function CustoViagemPage() {
  const { perfil, firebaseUser } = useAuth();

  const [ufOrigem, setUfOrigem] = useState<EstadoUF>("SP");
  const [cidadeOrigem, setCidadeOrigem] = useState("");
  const [ufDestino, setUfDestino] = useState<EstadoUF>("MS");
  const [cidadeDestino, setCidadeDestino] = useState("");
  const [eixos, setEixos] = useState<Eixos>(5);
  const [tipo, setTipo] = useState<TipoCarga>("geral");
  const [consumo, setConsumo] = useState(String(CONSUMO_PADRAO[5]).replace(".", ","));
  const [diesel, setDiesel] = useState(num(DIESEL_REFERENCIA, 2));
  const [pedagio, setPedagio] = useState("");
  const [tarifaEixo, setTarifaEixo] = useState(num(TARIFA_MEDIA_POR_EIXO, 2));
  const [outros, setOutros] = useState("");
  const [valorFrete, setValorFrete] = useState("");
  const [idaVolta, setIdaVolta] = useState(false);

  const [rota, setRota] = useState<Rota | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [autoCalcular, setAutoCalcular] = useState(false);
  const mapaRef = useRef<HTMLDivElement>(null);

  // Vindo de um cartão de frete: rota e valor já preenchidos.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const de = q.get("de")?.split("|");
    const para = q.get("para")?.split("|");
    const v = q.get("valor");
    if (de?.length === 2 && ESTADOS.includes(de[0] as EstadoUF)) {
      setUfOrigem(de[0] as EstadoUF);
      setCidadeOrigem(de[1]);
    }
    if (para?.length === 2 && ESTADOS.includes(para[0] as EstadoUF)) {
      setUfDestino(para[0] as EstadoUF);
      setCidadeDestino(para[1]);
    }
    if (v && Number(v) > 0) setValorFrete(Number(v).toLocaleString("pt-BR"));
    if (de && para) setAutoCalcular(true);
  }, []);

  const premium = perfil ? isPremium(planoEfetivo(perfil)) : false;

  async function tracar() {
    if (!firebaseUser || !cidadeOrigem || !cidadeDestino) return;
    setCarregando(true);
    setErro(null);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/rota", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          origem: { uf: ufOrigem, cidade: cidadeOrigem },
          destino: { uf: ufDestino, cidade: cidadeDestino },
          eixos,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErro(json.erro ?? "Não foi possível traçar a rota.");
        setRota(null);
        return;
      }
      setRota(json as Rota);
      // No celular o mapa fica abaixo do formulário: leva a pessoa até ele.
      if (window.innerWidth < 1024) {
        setTimeout(() => mapaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
      }
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (autoCalcular && premium && firebaseUser && cidadeOrigem && cidadeDestino) {
      setAutoCalcular(false);
      void tracar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCalcular, premium, firebaseUser, cidadeOrigem, cidadeDestino]);

  const pontos = useMemo(() => (rota ? decodificarPolyline(rota.shape) : []), [rota]);

  // Contas da viagem
  const contas = useMemo(() => {
    if (!rota) return null;
    const km = rota.km * (idaVolta ? 2 : 1);
    const kmL = lerValorDigitado(consumo);
    const preco = lerValorDigitado(diesel);
    const litros = kmL > 0 ? km / kmL : 0;
    const custoDiesel = preco > 0 ? litros * preco : 0;
    // Pedágio: o valor digitado manda; em branco, estima pelas praças da rota.
    const nPracas = rota.pracas?.length ?? 0;
    const tarifa = lerValorDigitado(tarifaEixo) || 0;
    const pedDigitado = lerValorDigitado(pedagio);
    const pedEstimado = nPracas * tarifa * eixos;
    const manual = pedDigitado > 0;
    const ped = (manual ? pedDigitado : pedEstimado) * (idaVolta ? 2 : 1);
    const out = lerValorDigitado(outros) || 0;
    const total = custoDiesel + ped + out;
    const frete = lerValorDigitado(valorFrete);
    const piso = pisoAntt(rota.km, eixos, tipo);
    return {
      km,
      litros,
      custoDiesel,
      ped,
      nPracas,
      tarifa,
      pedEstimado,
      pedManual: manual,
      out,
      total,
      porKm: km > 0 ? total / km : 0,
      frete: frete > 0 ? frete : null,
      lucro: frete > 0 ? frete - total : null,
      piso,
    };
  }, [rota, idaVolta, consumo, diesel, pedagio, tarifaEixo, outros, valorFrete, eixos, tipo]);

  if (!perfil) return null;
  if (!premium) return <Convite />;

  function trocarEixos(e: Eixos) {
    setEixos(e);
    setConsumo(String(CONSUMO_PADRAO[e]).replace(".", ","));
    setRota(null);
  }

  return (
    <main className="container py-10">
      <AbasCalculadoras />
      <h1 className="mt-5 font-display text-3xl font-medium tracking-tight">Custo da viagem</h1>
      <p className="mt-1 max-w-2xl text-muted-foreground">
        Rota de caminhão desenhada no mapa, quilometragem, diesel, pedágio e o piso mínimo da ANTT
        para saber se o frete vale a pena.
      </p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,23rem)_1fr]">
        {/* Formulário */}
        <section className="surface h-fit rounded-2xl p-5 sm:p-6">
          <div className="space-y-4">
            <Trecho
              titulo="Origem"
              uf={ufOrigem}
              cidade={cidadeOrigem}
              onUf={(u) => {
                setUfOrigem(u);
                setCidadeOrigem("");
                setRota(null);
              }}
              onCidade={(c) => {
                setCidadeOrigem(c);
                setRota(null);
              }}
              marcador="border-2 border-carbon-900 bg-card"
            />
            <Trecho
              titulo="Destino"
              uf={ufDestino}
              cidade={cidadeDestino}
              onUf={(u) => {
                setUfDestino(u);
                setCidadeDestino("");
                setRota(null);
              }}
              onCidade={(c) => {
                setCidadeDestino(c);
                setRota(null);
              }}
              marcador="bg-trajetto"
            />

            <div className="grid grid-cols-2 gap-3">
              <Field label="Eixos carregados" htmlFor="eixos">
                <Select
                  id="eixos"
                  value={eixos}
                  onChange={(e) => trocarEixos(Number(e.target.value) as Eixos)}
                >
                  {EIXOS.map((e) => (
                    <option key={e} value={e}>
                      {e} eixos
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tipo de carga" htmlFor="tipo">
                <Select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoCarga)}>
                  {TIPOS_CARGA.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.rotulo}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={tracar}
              disabled={!cidadeOrigem || !cidadeDestino || carregando}
            >
              {carregando ? <Loader2 className="animate-spin" /> : <Route />}
              {rota ? "Traçar de novo" : "Traçar rota"}
            </Button>
            {erro && <p className="text-sm text-destructive">{erro}</p>}

            <div className="border-t border-border pt-4">
              <p className="mb-3 text-sm font-medium">Custos da viagem</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Consumo (km/L)" htmlFor="consumo">
                  <Input id="consumo" inputMode="decimal" value={consumo} onChange={(e) => setConsumo(e.target.value)} className="tabular font-mono" />
                </Field>
                <Field label="Diesel (R$/L)" htmlFor="diesel">
                  <Input id="diesel" inputMode="decimal" value={diesel} onChange={(e) => setDiesel(e.target.value)} className="tabular font-mono" />
                </Field>
                <Field label="Pedágio por eixo (R$)" htmlFor="tarifa">
                  <Input id="tarifa" inputMode="decimal" value={tarifaEixo} onChange={(e) => setTarifaEixo(e.target.value)} className="tabular font-mono" />
                </Field>
                <Field label="Outros (R$)" htmlFor="outros">
                  <Input id="outros" inputMode="decimal" placeholder="Diária, Arla..." value={outros} onChange={(e) => setOutros(e.target.value)} className="tabular font-mono" />
                </Field>
              </div>
              <Field
                label="Pedágio total (R$)"
                htmlFor="pedagio"
                className="mt-3"
                hint="Deixe em branco para usar a estimativa pelas praças da rota."
              >
                <Input
                  id="pedagio"
                  inputMode="decimal"
                  placeholder={contas && contas.pedEstimado > 0 ? `Estimado: ${num(contas.pedEstimado, 2)}` : "Automático"}
                  value={pedagio}
                  onChange={(e) => setPedagio(e.target.value)}
                  className="tabular font-mono"
                />
              </Field>
              <Field label="Valor do frete (R$)" htmlFor="frete" className="mt-3" hint="Para ver o lucro e comparar com o piso da ANTT.">
                <Input id="frete" inputMode="decimal" placeholder="Ex.: 12.000" value={valorFrete} onChange={(e) => setValorFrete(e.target.value)} className="tabular font-mono" />
              </Field>
              <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" checked={idaVolta} onChange={(e) => setIdaVolta(e.target.checked)} className="size-4 accent-trajetto" />
                Somar a volta (diesel e pedágio em dobro)
              </label>
            </div>
          </div>
        </section>

        {/* Mapa e resultado */}
        <section className="flex min-w-0 flex-col gap-4">
          <div ref={mapaRef} className="surface relative h-[280px] scroll-mt-24 overflow-hidden rounded-2xl sm:h-[360px]">
            {rota ? (
              <MapaRota
                pontos={pontos}
                origem={rota.origem}
                destino={rota.destino}
                pracas={rota.pracas ?? []}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 bg-secondary/60 p-6 text-center">
                <MapPinned className="size-8 text-muted-foreground/60" />
                <p className="text-sm text-muted-foreground">
                  {carregando
                    ? "Traçando a rota do caminhão..."
                    : "Escolha origem e destino e toque em Traçar rota."}
                </p>
              </div>
            )}
            {rota && (
              <div className="pointer-events-none absolute left-14 right-3 top-3 z-[500] flex flex-wrap gap-1.5">
                <span className="rounded-full bg-carbon-900 px-3 py-1.5 font-mono text-xs text-white shadow">
                  {num(rota.km)} km
                </span>
                <span className="flex items-center gap-1 rounded-full bg-card px-3 py-1.5 text-xs shadow">
                  <Clock className="size-3" /> {horasTexto(rota.horas)} rodando
                </span>
                {rota.temPedagio && (
                  <span className="rounded-full bg-rodovia-300 px-3 py-1.5 text-xs font-medium text-[#3b2800] shadow">
                    {rota.pracas?.length
                      ? `${rota.pracas.length} ${rota.pracas.length === 1 ? "pedágio" : "pedágios"} no caminho`
                      : "Rota com pedágio"}
                  </span>
                )}
              </div>
            )}
          </div>

          {contas && rota && (
            <div className="grid gap-4 md:grid-cols-2">
              {/* Custo */}
              <div className="faixa-grafite rounded-2xl bg-carbon-900 p-5 text-white sm:p-6">
                <p className="font-mono text-xs text-white/55">
                  Custo da viagem{idaVolta ? " (ida e volta)" : ""}
                </p>
                <p className="tabular mt-1 font-display text-4xl font-medium tracking-tight text-trajetto">
                  {formatCurrencyBRL(contas.total)}
                </p>
                <p className="mt-1 font-mono text-xs text-white/55">
                  {formatCurrencyBRL(contas.porKm)} por km · {num(contas.km)} km
                </p>
                <dl className="mt-5 space-y-2.5 text-sm">
                  <Linha rotulo={`Diesel · ${num(contas.litros)} L`} valor={formatCurrencyBRL(contas.custoDiesel)} />
                  <Linha
                    rotulo={
                      contas.pedManual
                        ? "Pedágios (informado)"
                        : `Pedágios · ${contas.nPracas} ${contas.nPracas === 1 ? "praça" : "praças"}`
                    }
                    valor={contas.ped > 0 ? formatCurrencyBRL(contas.ped) : "—"}
                  />
                  {!contas.pedManual && contas.nPracas > 0 && (
                    <p className="text-right font-mono text-[11px] text-white/45">
                      estimativa: {contas.nPracas} × R$ {num(contas.tarifa, 2)} × {eixos} eixos
                      {idaVolta ? " × 2" : ""}
                    </p>
                  )}
                  <Linha rotulo="Outros" valor={contas.out > 0 ? formatCurrencyBRL(contas.out) : "—"} />
                </dl>
                {contas.lucro !== null && (
                  <div className="mt-5 border-t border-white/15 pt-4">
                    <Linha
                      rotulo="Lucro estimado"
                      valor={formatCurrencyBRL(contas.lucro)}
                      forte
                      cor={contas.lucro >= 0 ? "text-[#4cc488]" : "text-red-300"}
                    />
                    {contas.frete && (
                      <p className="mt-1 text-right font-mono text-xs text-white/50">
                        {num((contas.lucro / contas.frete) * 100, 1)}% do frete
                      </p>
                    )}
                  </div>
                )}
                {rota.temPedagio && !rota.pracasContadas && !contas.pedManual && (
                  <p className="mt-4 flex items-start gap-1.5 text-xs text-rodovia-300">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                    A rota tem pedágio, mas não deu para contar as praças agora. Informe o total no
                    campo Pedágio total ou trace de novo.
                  </p>
                )}
              </div>

              {/* Piso ANTT */}
              <div className="surface rounded-2xl p-5 sm:p-6">
                <p className="font-mono text-xs text-muted-foreground">Piso mínimo da ANTT (ida)</p>
                <p className="tabular mt-1 font-display text-4xl font-medium tracking-tight">
                  {formatCurrencyBRL(contas.piso.valor)}
                </p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {num(rota.km)} km × R$ {num(contas.piso.ccd, 4)} + R$ {num(contas.piso.cc, 2)}
                </p>

                {contas.frete && (
                  <div
                    className={cn(
                      "mt-5 rounded-xl p-3.5 text-sm",
                      contas.frete >= contas.piso.valor
                        ? "bg-trajetto/[0.08] text-trajetto"
                        : "bg-destructive/10 text-destructive",
                    )}
                  >
                    {contas.frete >= contas.piso.valor ? (
                      <>
                        O frete está <strong>{formatCurrencyBRL(contas.frete - contas.piso.valor)}</strong> acima do piso.
                      </>
                    ) : (
                      <>
                        O frete está <strong>{formatCurrencyBRL(contas.piso.valor - contas.frete)}</strong> abaixo do piso da ANTT.
                      </>
                    )}
                  </div>
                )}

                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Tabela A, {TIPOS_CARGA.find((t) => t.id === tipo)?.rotulo.toLowerCase()}, {eixos} eixos carregados.{" "}
                  {ANTT_FONTE}. Para confirmar, use a calculadora oficial da ANTT.
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Rota e praças de pedágio pelo Valhalla (OpenStreetMap), com perfil de caminhão. Distância,
            tempo e pedágio são estimativas: o pedágio usa uma tarifa média por eixo e cada praça tem
            seu preço. Consumo, diesel e tarifa podem ser ajustados.
          </p>
        </section>
      </div>
    </main>
  );
}

function Trecho({
  titulo,
  uf,
  cidade,
  onUf,
  onCidade,
  marcador,
}: {
  titulo: string;
  uf: EstadoUF;
  cidade: string;
  onUf: (u: EstadoUF) => void;
  onCidade: (c: string) => void;
  marcador: string;
}) {
  return (
    <div className="rounded-xl bg-secondary p-3">
      <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className={cn("size-2.5 rounded-full", marcador)} />
        {titulo}
      </p>
      <div className="grid grid-cols-[4.5rem_1fr] gap-2">
        <Select value={uf} onChange={(e) => onUf(e.target.value as EstadoUF)} aria-label={`Estado de ${titulo.toLowerCase()}`}>
          {ESTADOS.map((uf) => (
            <option key={uf} value={uf}>{uf}</option>
          ))}
        </Select>
        <CidadeCombobox estado={uf} value={cidade} onChange={onCidade} />
      </div>
    </div>
  );
}

function Linha({
  rotulo,
  valor,
  forte,
  cor,
}: {
  rotulo: string;
  valor: string;
  forte?: boolean;
  cor?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={forte ? "text-white" : "text-white/60"}>{rotulo}</dt>
      <dd className={cn("tabular font-mono", cor ?? (forte ? "text-white" : "text-white/85"))}>{valor}</dd>
    </div>
  );
}

function Convite() {
  return (
    <main className="container max-w-3xl py-10">
      <AbasCalculadoras />
      <h1 className="mt-5 font-display text-3xl font-medium tracking-tight">Custo da viagem</h1>
      <p className="mt-1 text-muted-foreground">
        Antes de fechar um frete, saiba quanto a viagem custa e se o valor oferecido cobre o piso da
        ANTT.
      </p>

      <div className="surface premium-borda premium-brilho mt-8 rounded-2xl p-6">
        <ul className="space-y-3 text-sm">
          {[
            "Rota de caminhão desenhada no mapa, com km e tempo",
            "Diesel calculado pelo consumo do seu caminhão",
            "Pedágio, outros custos e lucro estimado",
            "Comparação com o piso mínimo da ANTT por eixos e tipo de carga",
          ].map((t) => (
            <li key={t} className="flex gap-2.5">
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-trajetto" />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Lock className="size-4" /> Exclusivo do Premium
          </p>
          <Button asChild variant="premium" size="md">
            <Link href="/planos">Ver planos</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
