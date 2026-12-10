"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Trash2, Truck } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { CidadeCombobox } from "@/features/fretes/components/cidade-combobox";
import { CARROCERIAS, MAX_DESTINOS, REGRAS_DISPONIVEL, ROTULO_VEICULO, VEICULOS_DISPONIVEL } from "@/config/disponibilidade";
import { isPremium } from "@/config/planos";
import { ESTADOS, type EstadoUF } from "@/types";
import { cn } from "@/lib/utils";

interface Anuncio {
  id: string;
  cidadeOrigem: string;
  ufOrigem: string;
  destinos: string[];
  qualquerDestino: boolean;
  veiculo: string;
  carroceria: string;
  saida: string;
  expiraEm: number;
  noAr: boolean;
}

async function api(metodo: "GET" | "POST" | "DELETE", q = "", corpo?: object) {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  const res = await fetch(`/api/disponiveis${q}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${await u.getIdToken()}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const d = (await res.json().catch(() => ({}))) as { anuncios?: Anuncio[]; erro?: string };
  if (!res.ok) throw new Error(d.erro ?? "Falha.");
  return d;
}

const hojeISO = () => new Date(Date.now() - 4 * 3600_000).toISOString().slice(0, 10);
const dataBR = (iso: string) => iso.split("-").reverse().join("/");

/** Motorista avisa que está com o caminhão vazio, e as empresas chamam no WhatsApp. */
export default function DisponivelPage() {
  const { perfil } = useAuth();
  const pro = isPremium(perfil?.plano);
  const regras = pro ? REGRAS_DISPONIVEL.pro : REGRAS_DISPONIVEL.gratuito;

  const [meus, setMeus] = useState<Anuncio[] | null>(null);
  const [uf, setUf] = useState<EstadoUF>((perfil?.estado as EstadoUF) ?? "MS");
  const [cidade, setCidade] = useState(perfil?.cidade ?? "");
  const [destinos, setDestinos] = useState<string[]>([]);
  const [qualquer, setQualquer] = useState(false);
  const [veiculo, setVeiculo] = useState("");
  const [carroceria, setCarroceria] = useState("");
  const [toneladas, setToneladas] = useState("");
  const [saida, setSaida] = useState(hojeISO());
  const [obs, setObs] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const carregar = useCallback(() => {
    api("GET", "?meus=1")
      .then((d) => setMeus(d.anuncios ?? []))
      .catch(() => setMeus([]));
  }, []);
  useEffect(carregar, [carregar]);

  // Vindo de "Frete de volta" em Viagens: já preenche a cidade onde ele vai ficar vazio.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const u = q.get("uf");
    const c = q.get("cidade");
    if (u && (ESTADOS as readonly string[]).includes(u)) {
      setUf(u as EstadoUF);
      if (c) setCidade(c);
    }
  }, []);

  if (!perfil) return null;
  if (perfil.tipoConta !== "motorista") {
    return (
      <main className="container max-w-xl py-16 text-center">
        <p className="text-muted-foreground">Esta página é para motoristas.</p>
        <Button asChild variant="primary" className="mt-4">
          <Link href="/caminhoes">Ver caminhões disponíveis</Link>
        </Button>
      </main>
    );
  }

  function alternar(u: string) {
    setDestinos((d) => (d.includes(u) ? d.filter((x) => x !== u) : d.length < MAX_DESTINOS ? [...d, u] : d));
  }

  async function publicar() {
    setErro(null);
    setOk(false);
    setEnviando(true);
    try {
      await api("POST", "", {
        ufOrigem: uf,
        cidadeOrigem: cidade,
        destinos,
        qualquerDestino: qualquer,
        veiculo,
        carroceria,
        capacidadeT: toneladas ? Number(toneladas.replace(",", ".")) : undefined,
        saida,
        observacao: obs,
      });
      setOk(true);
      setObs("");
      carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setEnviando(false);
    }
  }

  async function remover(id: string) {
    await api("DELETE", `?id=${encodeURIComponent(id)}`).catch(() => {});
    carregar();
  }

  const noAr = (meus ?? []).filter((a) => a.noAr);

  return (
    <main className="container max-w-3xl py-10">
      <CabecalhoPagina
        titulo="Estou com o caminhão vazio"
        descricao="Diga onde você está, quando sai e para onde aceita ir. As empresas veem o anúncio e te chamam no WhatsApp."
      />

      {noAr.length > 0 && (
        <section className="mt-8 space-y-3">
          <p className="text-sm font-medium">No ar agora</p>
          {noAr.map((a) => (
            <div key={a.id} className="surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="min-w-0">
                <p className="font-medium">
                  {a.cidadeOrigem}/{a.ufOrigem} → {a.qualquerDestino ? "qualquer destino" : a.destinos.join(", ")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {[ROTULO_VEICULO[a.veiculo], a.carroceria].filter(Boolean).join(" ")} · saída {dataBR(a.saida)} · no ar até{" "}
                  {new Date(a.expiraEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => remover(a.id)}>
                <Trash2 className="size-4" /> Tirar do ar
              </Button>
            </div>
          ))}
        </section>
      )}

      <section className="surface mt-8 space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-[84px_1fr] gap-2">
          <Field label="Estou em" htmlFor="ufO">
            <Select
              id="ufO"
              value={uf}
              onChange={(e) => {
                setUf(e.target.value as EstadoUF);
                setCidade("");
              }}
            >
              {ESTADOS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Cidade" htmlFor="cidO">
            <CidadeCombobox id="cidO" estado={uf} value={cidade} onChange={setCidade} />
          </Field>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Aceito ir para</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={qualquer} onChange={(e) => setQualquer(e.target.checked)} />
              Qualquer destino
            </label>
          </div>
          {!qualquer && (
            <>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ESTADOS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => alternar(u)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                      destinos.includes(u)
                        ? "border-trajetto bg-trajetto text-white"
                        : "border-foreground/[0.12] hover:bg-secondary",
                    )}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">Até {MAX_DESTINOS} estados.</p>
            </>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tipo do caminhão" htmlFor="veiculo">
            <Select id="veiculo" value={veiculo} onChange={(e) => setVeiculo(e.target.value)}>
              <option value="">Escolha</option>
              {VEICULOS_DISPONIVEL.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.rotulo}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Carroceria" htmlFor="carroceria">
            <Select id="carroceria" value={carroceria} onChange={(e) => setCarroceria(e.target.value)}>
              <option value="">Escolha</option>
              {CARROCERIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Capacidade (toneladas)" htmlFor="toneladas" hint="Opcional">
            <Input
              id="toneladas"
              inputMode="decimal"
              placeholder="Ex.: 14"
              value={toneladas}
              onChange={(e) => setToneladas(e.target.value.replace(/[^\d,.]/g, "").slice(0, 5))}
            />
          </Field>
        </div>

        <Field label="Saio a partir de" htmlFor="saida">
          <Input id="saida" type="date" min={hojeISO()} value={saida} onChange={(e) => setSaida(e.target.value)} />
        </Field>

        <Field label="Observação (opcional)" htmlFor="obs" hint="Sem telefone: as empresas chamam pelo botão do WhatsApp.">
          <Textarea
            id="obs"
            maxLength={240}
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            placeholder="Ex.: aceito carga paletizada, tenho lona e cinta"
          />
        </Field>

        <Button variant="primary" size="lg" className="w-full" onClick={publicar} disabled={enviando}>
          {enviando ? <Loader2 className="size-4 animate-spin" /> : <Truck className="size-4" />}
          Anunciar caminhão disponível
        </Button>
        {ok && <p className="text-sm text-trajetto">Anúncio no ar. Você recebe um aviso quando alguém chamar.</p>}
        {erro && <p className="text-sm text-destructive">{erro}</p>}
        <p className="text-xs text-muted-foreground">
          {pro
            ? `Motorista Pro: até ${regras.ativos} anúncios ao mesmo tempo, ${regras.dias} dias no ar e no topo da lista.`
            : `No gratuito: 1 anúncio por vez, ${regras.dias} dias no ar. `}
          {!pro && (
            <Link href="/planos" className="text-trajetto underline-offset-4 hover:underline">
              Com o Motorista Pro são 3 anúncios, 7 dias no ar e no topo da lista.
            </Link>
          )}
        </p>
      </section>
    </main>
  );
}
