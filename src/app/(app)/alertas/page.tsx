"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BellOff, BellRing, Loader2, Plus, Repeat, Trash2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { CidadeCombobox } from "@/features/fretes/components/cidade-combobox";
import { desligarPush, estadoPush, ligarPush, type EstadoPush } from "@/features/alertas/push";
import type { EstadoUF } from "@/types";
import { ESTADOS } from "@/types";
import { cn } from "@/lib/utils";
import { EsqueletoItensLista } from "@/components/shared/esqueletos";

interface Rota {
  id: string;
  ufOrigem: EstadoUF;
  cidadeOrigem: string | null;
  ufDestino: EstadoUF;
  cidadeDestino: string | null;
}

async function api(metodo: "GET" | "POST" | "DELETE", corpo?: object, id?: string) {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  const res = await fetch(`/api/rotas-alerta${id ? `?id=${id}` : ""}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${await u.getIdToken()}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const d = (await res.json().catch(() => ({}))) as { rotas?: Rota[]; limite?: number; erro?: string };
  if (!res.ok) throw new Error(d.erro ?? "Falha.");
  return d;
}

const nomeLugar = (uf: string, cidade: string | null) => (cidade ? cidade : `Qualquer cidade de ${uf}`);

function AvisosNoCelular() {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    estadoPush().then(setEstado).catch(() => setEstado("indisponivel"));
  }, []);

  async function alternar() {
    setOcupado(true);
    setErro(null);
    try {
      setEstado(estado === "ligado" ? await desligarPush() : await ligarPush());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível.");
    } finally {
      setOcupado(false);
    }
  }

  const ligado = estado === "ligado";
  return (
    <section className="rounded-2xl border border-foreground/[0.08] bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-3">
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full",
              ligado ? "bg-trajetto/10 text-trajetto" : "bg-foreground/[0.05] text-muted-foreground",
            )}
          >
            {ligado ? <BellRing className="size-5" /> : <BellOff className="size-5" />}
          </span>
          <div>
            <p className="font-medium">Avisos neste aparelho</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {estado === "indisponivel"
                ? "Este navegador não recebe avisos. No iPhone, adicione o Trajjeto à tela de início pelo Safari e abra por lá."
                : estado === "bloqueado"
                  ? "Os avisos estão bloqueados. Libere nas configurações do navegador, no cadeado ao lado do endereço."
                  : ligado
                    ? "Ligado. Você recebe o aviso mesmo com o site fechado."
                    : "Receba o aviso na hora, mesmo com o site fechado. Não custa nada."}
            </p>
          </div>
        </div>
        {(estado === "ligado" || estado === "desligado") && (
          <Button variant={ligado ? "outline" : "primary"} size="sm" disabled={ocupado} onClick={alternar}>
            {ocupado && <Loader2 className="size-4 animate-spin" />}
            {ligado ? "Desligar" : "Ligar avisos"}
          </Button>
        )}
      </div>
      {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
    </section>
  );
}

function MinhasRotas() {
  const [rotas, setRotas] = useState<Rota[] | null>(null);
  const [limite, setLimite] = useState(6);
  const [form, setForm] = useState({ ufOrigem: "SP" as EstadoUF, cidadeOrigem: "", ufDestino: "MS" as EstadoUF, cidadeDestino: "" });
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const aplicar = useCallback((d: { rotas?: Rota[]; limite?: number }) => {
    setRotas(d.rotas ?? []);
    if (d.limite) setLimite(d.limite);
  }, []);

  useEffect(() => {
    api("GET").then(aplicar).catch(() => setRotas([]));
  }, [aplicar]);

  async function salvar(r = form) {
    setOcupado(true);
    setErro(null);
    try {
      aplicar(await api("POST", { ...r, cidadeOrigem: r.cidadeOrigem || null, cidadeDestino: r.cidadeDestino || null }));
      setForm((f) => ({ ...f, cidadeOrigem: "", cidadeDestino: "" }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setOcupado(false);
    }
  }

  async function remover(id: string) {
    try {
      aplicar(await api("DELETE", undefined, id));
    } catch {
      /* ignora */
    }
  }

  // Sugere a volta de cada rota salva que ainda não tem a volta.
  const voltas = (rotas ?? []).filter(
    (r) =>
      !(rotas ?? []).some(
        (o) =>
          o.ufOrigem === r.ufDestino &&
          o.ufDestino === r.ufOrigem &&
          o.cidadeOrigem === r.cidadeDestino &&
          o.cidadeDestino === r.cidadeOrigem,
      ),
  );

  return (
    <section className="rounded-2xl border border-foreground/[0.08] bg-card p-5">
      <div className="flex items-baseline justify-between">
        <p className="font-medium">Minhas rotas</p>
        <p className="font-mono text-xs text-muted-foreground">
          {rotas?.length ?? 0} de {limite}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Quando sair um frete numa dessas rotas, você recebe o aviso na hora. Deixe a cidade em branco para
        qualquer cidade do estado.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Você também recebe os avisos de interdição do DNIT nos estados de saída e de chegada das suas rotas.{" "}
        <Link href="/rodovias" className="text-trajetto underline-offset-4 hover:underline">
          Ver rodovias interditadas
        </Link>
      </p>
      {limite < 6 && (
        <p className="mt-2 text-xs text-muted-foreground">
          No gratuito são {limite} rotas. Com o{" "}
          <Link href="/planos" className="text-trajetto underline-offset-4 hover:underline">
            Motorista Pro
          </Link>{" "}
          são 6, e o aviso chega pelo menos 15 minutos antes dos outros motoristas.
        </p>
      )}

      <ul className="mt-4 space-y-2">
        {rotas === null && <EsqueletoItensLista />}
        {rotas?.length === 0 && (
          <li className="rounded-xl border border-dashed border-foreground/15 px-4 py-5 text-center text-sm text-muted-foreground">
            Nenhuma rota ainda. Comece pela que você mais roda, e salve a volta também.
          </li>
        )}
        {rotas?.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-foreground/[0.08] bg-background px-4 py-3">
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
              <span className="truncate">{nomeLugar(r.ufOrigem, r.cidadeOrigem)}</span>
              <span className="font-mono text-[11px] text-muted-foreground">{r.ufOrigem}</span>
              <ArrowRight className="size-3.5 text-trajetto" />
              <span className="truncate">{nomeLugar(r.ufDestino, r.cidadeDestino)}</span>
              <span className="font-mono text-[11px] text-muted-foreground">{r.ufDestino}</span>
            </span>
            <button
              type="button"
              onClick={() => remover(r.id)}
              aria-label="Remover rota"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>

      {voltas.length > 0 && (rotas?.length ?? 0) < limite && (
        <div className="mt-3 flex flex-wrap gap-2">
          {voltas.slice(0, 3).map((r) => (
            <button
              key={r.id}
              type="button"
              disabled={ocupado}
              onClick={() =>
                salvar({
                  ufOrigem: r.ufDestino,
                  cidadeOrigem: r.cidadeDestino ?? "",
                  ufDestino: r.ufOrigem,
                  cidadeDestino: r.cidadeOrigem ?? "",
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-trajetto/25 bg-trajetto/[0.06] px-3 py-1.5 text-xs text-trajetto hover:bg-trajetto/[0.12]"
            >
              <Repeat className="size-3.5" />
              Salvar a volta: {r.cidadeDestino ?? r.ufDestino} → {r.cidadeOrigem ?? r.ufOrigem}
            </button>
          ))}
        </div>
      )}

      {(rotas?.length ?? 0) < limite && (
        <div className="mt-5 border-t border-foreground/[0.06] pt-5">
          <p className="text-sm font-medium">Nova rota</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="grid grid-cols-[84px_1fr] gap-2">
              <Field label="Saindo de" htmlFor="ufO">
                <Select id="ufO" value={form.ufOrigem} onChange={(e) => setForm({ ...form, ufOrigem: e.target.value as EstadoUF, cidadeOrigem: "" })}>
                  {ESTADOS.map((uf) => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Cidade" htmlFor="cidO">
                <CidadeCombobox id="cidO" estado={form.ufOrigem} value={form.cidadeOrigem} onChange={(v) => setForm((f) => ({ ...f, cidadeOrigem: v }))} />
              </Field>
            </div>
            <div className="grid grid-cols-[84px_1fr] gap-2">
              <Field label="Indo para" htmlFor="ufD">
                <Select id="ufD" value={form.ufDestino} onChange={(e) => setForm({ ...form, ufDestino: e.target.value as EstadoUF, cidadeDestino: "" })}>
                  {ESTADOS.map((uf) => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Cidade" htmlFor="cidD">
                <CidadeCombobox id="cidD" estado={form.ufDestino} value={form.cidadeDestino} onChange={(v) => setForm((f) => ({ ...f, cidadeDestino: v }))} />
              </Field>
            </div>
          </div>
          {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
          <Button variant="primary" size="sm" className="mt-4" disabled={ocupado} onClick={() => salvar()}>
            {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Salvar rota
          </Button>
        </div>
      )}
    </section>
  );
}

export default function AlertasPage() {
  const { perfil } = useAuth();
  if (!perfil) return null;
  const motorista = perfil.tipoConta === "motorista";
  return (
    <main className="container max-w-3xl py-10">
      <h1 className="font-display text-3xl font-medium tracking-tight">
        {motorista ? "Alertas de frete" : "Avisos"}
      </h1>
      <p className="mt-1 text-muted-foreground">
        {motorista
          ? "Diga por onde você roda e deixe o Trajjeto procurar frete por você, inclusive para a volta."
          : "Saiba na hora quando o motorista carregar, sair para viagem e entregar a sua carga."}
      </p>
      <div className="mt-8 space-y-4">
        <AvisosNoCelular />
        {motorista && <MinhasRotas />}
      </div>
    </main>
  );
}
