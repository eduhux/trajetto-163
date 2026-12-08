"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Calculator, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { isPremium } from "@/config/planos";
import {
  ANOS_DISPONIVEIS,
  ANO_PADRAO,
  AVISO_ESTIMATIVA,
  REGIMES,
  aliquotasDoAno,
  type RegimeTributario,
} from "@/config/tributos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import {
  calcularFrete,
  formatarPercentual,
  type ModoCalculo,
  type ResultadoCalculo,
} from "@/lib/tributos/calculo";
import { lerRegimeSalvo, lerValorDigitado, salvarRegime } from "@/features/tributos/regime-salvo";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { EntendaImposto } from "@/features/tributos/entenda-imposto-dialog";

const MODOS: { id: ModoCalculo; titulo: string; ajuda: string }[] = [
  { id: "recebo", titulo: "Quanto sobra", ajuda: "Você já tem o valor do frete" },
  { id: "cobrar", titulo: "Quanto cobrar", ajuda: "Você sabe quanto quer receber" },
];

type Conferencia =
  | { estado: "parado" }
  | { estado: "carregando" }
  | { estado: "ok"; fonte: "receita" | "trajetto"; memoria: string | null }
  | { estado: "erro"; mensagem: string };

export default function FreteLiquidoPage() {
  const { perfil, firebaseUser } = useAuth();

  const [modo, setModo] = useState<ModoCalculo>("recebo");
  const [valorTexto, setValorTexto] = useState("");
  const [ano, setAno] = useState(ANO_PADRAO);
  const [regime, setRegime] = useState<RegimeTributario>("regular");
  const [usarOutra, setUsarOutra] = useState(false);
  const [outraTexto, setOutraTexto] = useState("");
  const [conf, setConf] = useState<Conferencia>({ estado: "parado" });

  // Valor vindo do cartão do frete e regime lembrado neste aparelho.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("valor");
    if (v && Number(v) > 0) setValorTexto(Number(v).toLocaleString("pt-BR"));
  }, []);
  useEffect(() => {
    if (perfil?.uid) setRegime(lerRegimeSalvo(perfil.uid));
  }, [perfil?.uid]);

  const valor = lerValorDigitado(valorTexto);
  const outra = usarOutra ? lerValorDigitado(outraTexto) : NaN;
  const valido = Number.isFinite(valor) && valor > 0 && valor <= 10_000_000;

  const resultado: ResultadoCalculo | null = useMemo(() => {
    if (!valido) return null;
    return calcularFrete({
      modo,
      valor,
      ano,
      regime,
      aliquotaPersonalizada: usarOutra && Number.isFinite(outra) ? outra : null,
    });
  }, [valido, modo, valor, ano, regime, usarOutra, outra]);

  // Qualquer mudança invalida a conferência anterior.
  useEffect(() => {
    setConf({ estado: "parado" });
  }, [modo, valorTexto, ano, regime, usarOutra, outraTexto]);

  if (!perfil) return null;
  const premium = isPremium(planoEfetivo(perfil));
  if (!premium) return <Convite />;

  function trocarRegime(r: RegimeTributario) {
    setRegime(r);
    salvarRegime(perfil?.uid, r);
  }

  async function conferir() {
    if (!firebaseUser || !resultado) return;
    setConf({ estado: "carregando" });
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/tributos/frete", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          modo,
          valor,
          ano,
          regime,
          aliquotaPersonalizada: usarOutra && Number.isFinite(outra) ? outra : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setConf({ estado: "erro", mensagem: json.erro ?? "Não foi possível conferir agora." });
        return;
      }
      setConf({ estado: "ok", fonte: json.fonte, memoria: json.memoria ?? null });
    } catch {
      setConf({ estado: "erro", mensagem: "Sem conexão. Tente de novo." });
    }
  }

  const infoAno = aliquotasDoAno(ano);
  const ajudaRegime = REGIMES.find((r) => r.id === regime)?.ajuda;
  const podeConferirNaReceita = regime === "regular" && !usarOutra && ano >= 2027;

  return (
    <main className="container max-w-4xl py-10">
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-rodovia/15 px-2 py-0.5 font-mono text-xs text-rodovia-500">
          Premium
        </span>
        <span className="font-mono text-xs text-muted-foreground">Reforma Tributária</span>
      </div>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Frete líquido</h1>
      <p className="mt-1 max-w-xl text-muted-foreground">
        Veja quanto sobra de um frete depois da CBS e do IBS, ou quanto cobrar para receber o
        valor que você quer.
      </p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_minmax(0,22rem)]">
        {/* Formulário */}
        <section className="surface rounded-2xl p-5 sm:p-7">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
            {MODOS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModo(m.id)}
                aria-pressed={modo === m.id}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-left transition-colors",
                  modo === m.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="block text-sm font-medium">{m.titulo}</span>
                <span className="block text-xs text-muted-foreground">{m.ajuda}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-5">
            <Field
              label={modo === "recebo" ? "Valor do frete (R$)" : "Quanto você quer receber (R$)"}
              htmlFor="valor"
              hint={
                modo === "recebo"
                  ? "O total que o cliente vai pagar, já com imposto."
                  : "O que precisa sobrar para você, sem CBS e IBS."
              }
            >
              <Input
                id="valor"
                inputMode="decimal"
                placeholder="Ex.: 5.000"
                value={valorTexto}
                onChange={(e) => setValorTexto(e.target.value)}
                className="tabular h-12 font-mono text-lg"
              />
            </Field>

            <Field label="Quem emite a nota do frete" htmlFor="regime" hint={ajudaRegime}>
              <Select
                id="regime"
                value={regime}
                onChange={(e) => trocarRegime(e.target.value as RegimeTributario)}
              >
                {REGIMES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.rotulo}
                  </option>
                ))}
              </Select>
            </Field>

            <div className="space-y-1.5">
              <p className="text-sm font-medium">Ano do frete</p>
              <div className="flex flex-wrap gap-2">
                {ANOS_DISPONIVEIS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAno(a)}
                    aria-pressed={ano === a}
                    className={cn(
                      "tabular h-10 rounded-lg border px-4 font-mono text-sm transition-colors",
                      ano === a
                        ? "border-trajetto bg-trajetto/10 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{infoAno.nota}</p>
            </div>

            <div className="rounded-xl bg-secondary p-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={usarOutra}
                  onChange={(e) => setUsarOutra(e.target.checked)}
                  className="size-4 accent-trajetto"
                />
                Usar a alíquota que meu contador passou
              </label>
              {usarOutra && (
                <div className="mt-3 flex items-center gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="Ex.: 4,5"
                    value={outraTexto}
                    onChange={(e) => setOutraTexto(e.target.value)}
                    className="tabular w-32 font-mono"
                    aria-label="Alíquota total de CBS e IBS"
                  />
                  <span className="text-sm text-muted-foreground">% de CBS e IBS juntos</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Resultado */}
        <section className="faixa-grafite flex flex-col rounded-2xl bg-carbon-900 p-5 text-white sm:p-7 lg:self-start">
          <p className="font-mono text-xs text-white/55">
            {modo === "recebo" ? "Sobra para você" : "Cobre do cliente"}
          </p>
          <p className="tabular mt-1 font-display text-4xl font-medium tracking-tight text-trajetto">
            {resultado
              ? formatCurrencyBRL(modo === "recebo" ? resultado.liquido : resultado.totalNota)
              : "R$ —"}
          </p>

          <dl className="mt-6 space-y-3 text-sm">
            <Linha
              rotulo="Valor do serviço"
              valor={resultado ? formatCurrencyBRL(resultado.liquido) : "—"}
            />
            {resultado?.personalizada ? (
              <Linha
                rotulo={`CBS e IBS (${formatarPercentual(resultado.aliquotaTotal)})`}
                valor={formatCurrencyBRL(resultado.impostos)}
              />
            ) : (
              <>
                <Linha
                  rotulo={`CBS${resultado ? ` (${formatarPercentual(resultado.aliquotaCbs)})` : ""}`}
                  valor={resultado ? formatCurrencyBRL(resultado.cbs) : "—"}
                />
                <Linha
                  rotulo={`IBS${resultado ? ` (${formatarPercentual(resultado.aliquotaIbs)})` : ""}`}
                  valor={resultado ? formatCurrencyBRL(resultado.ibs) : "—"}
                />
              </>
            )}
            <div className="border-t border-white/15 pt-3">
              <Linha
                rotulo="Total da nota"
                valor={resultado ? formatCurrencyBRL(resultado.totalNota) : "—"}
                forte
              />
            </div>
          </dl>

          {resultado && regime !== "regular" && !usarOutra && (
            <p className="mt-4 text-xs text-white/60">
              Nesse regime a CBS e o IBS não são somados por fora da nota.
            </p>
          )}
          {resultado?.anoTeste && regime === "regular" && (
            <p className="mt-4 text-xs text-white/60">
              Em 2026 o valor aparece na nota, mas é compensado com PIS e Cofins.
            </p>
          )}

          <div className="mt-auto pt-6">
            {podeConferirNaReceita && (
              <>
                {conf.estado === "ok" ? (
                  <p className="flex items-start gap-2 text-xs text-white/80">
                    <BadgeCheck className="mt-px size-4 shrink-0 text-trajetto" />
                    {conf.fonte === "receita"
                      ? "Conferido com a calculadora oficial da Receita Federal."
                      : "A calculadora da Receita não respondeu agora. Valor calculado pelo Trajjeto com as mesmas alíquotas."}
                  </p>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    className="w-full"
                    disabled={!resultado || conf.estado === "carregando"}
                    onClick={conferir}
                  >
                    {conf.estado === "carregando" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Calculator className="size-4" />
                    )}
                    Conferir na calculadora da Receita
                  </Button>
                )}
                {conf.estado === "erro" && (
                  <p className="mt-2 text-xs text-red-300">{conf.mensagem}</p>
                )}
                {conf.estado === "ok" && conf.memoria && (
                  <p className="mt-3 rounded-lg bg-white/5 p-3 text-xs leading-relaxed text-white/60">
                    {conf.memoria}
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <EntendaImposto />
        <p className="max-w-2xl text-xs text-muted-foreground">{AVISO_ESTIMATIVA}</p>
      </div>
    </main>
  );
}

function Linha({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={forte ? "text-white" : "text-white/60"}>{rotulo}</dt>
      <dd className={cn("tabular font-mono", forte ? "text-white" : "text-white/85")}>{valor}</dd>
    </div>
  );
}

/** Tela para quem ainda não é Premium: mostra um exemplo e o caminho para assinar. */
function Convite() {
  const exemplo = calcularFrete({ modo: "recebo", valor: 5000, ano: ANO_PADRAO, regime: "regular" });
  return (
    <main className="container max-w-2xl py-10">
      <h1 className="font-display text-3xl font-medium tracking-tight">Frete líquido</h1>
      <p className="mt-1 text-muted-foreground">
        A partir de {ANO_PADRAO} a CBS passa a ser cobrada de verdade. Saiba quanto sobra de cada
        frete e quanto cobrar para não sair no prejuízo.
      </p>

      <div className="faixa-grafite mt-8 rounded-2xl bg-carbon-900 p-6 text-white sm:p-7">
        <p className="font-mono text-xs text-white/55">
          Exemplo: frete de {formatCurrencyBRL(5000)} em {ANO_PADRAO}
        </p>
        <dl className="mt-4 space-y-3 text-sm">
          <Linha rotulo="CBS e IBS" valor={formatCurrencyBRL(exemplo.impostos)} />
          <Linha rotulo="Sobra para quem faz o frete" valor={formatCurrencyBRL(exemplo.liquido)} forte />
        </dl>
        <p className="mt-4 text-xs text-white/55">
          Empresa no regime normal. Conferido com as alíquotas da calculadora oficial da Receita.
        </p>
      </div>

      <EntendaImposto className="mt-3" />

      <div className="surface mt-4 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rodovia/15 text-rodovia-500">
            <Lock className="size-4" />
          </span>
          <div>
            <p className="font-medium">Exclusivo do Premium</p>
            <p className="text-sm text-muted-foreground">
              Calculadora completa e o líquido em cada frete da busca.
            </p>
          </div>
        </div>
        <Button asChild variant="primary" size="md" className="shrink-0">
          <Link href="/planos">Ver planos</Link>
        </Button>
      </div>
    </main>
  );
}
