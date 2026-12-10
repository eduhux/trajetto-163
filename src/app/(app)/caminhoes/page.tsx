"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Star, Truck } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { SeloVerificado } from "@/components/shared/selo-verificado";
import { SeloProfissional } from "@/components/shared/selo-profissional";
import { IconeWhatsapp } from "@/features/fretes/components/botao-whatsapp";
import { Denunciar } from "@/features/denuncias/denunciar";
import { CARROCERIAS, ROTULO_VEICULO, VEICULOS_DISPONIVEL } from "@/config/disponibilidade";
import { ESTADOS } from "@/types";

interface Anuncio {
  id: string;
  nome: string;
  veiculo: string;
  carroceria: string;
  capacidadeKg: number;
  ufOrigem: string;
  cidadeOrigem: string;
  destinos: string[];
  qualquerDestino: boolean;
  saida: string;
  observacao: string;
  pro: boolean;
  verificado: boolean;
  profissional: boolean;
  nota: number;
  avaliacoes: number;
  uid: string;
  meu: boolean;
}

const dataBR = (iso: string) => iso.split("-").reverse().join("/");

/** Caminhões vazios esperando carga. Quem tem carga chama o motorista no WhatsApp. */
export default function CaminhoesPage() {
  const { perfil } = useAuth();
  const [lista, setLista] = useState<Anuncio[] | null>(null);
  const [origem, setOrigem] = useState("");
  const [destino, setDestino] = useState("");
  const [tipo, setTipo] = useState("");
  const [carroc, setCarroc] = useState("");
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ id: string; texto: string } | null>(null);

  useEffect(() => {
    (async () => {
      const u = auth.currentUser;
      if (!u) return;
      const res = await fetch("/api/disponiveis", { headers: { Authorization: `Bearer ${await u.getIdToken()}` } });
      const d = (await res.json().catch(() => ({}))) as { anuncios?: Anuncio[] };
      setLista(d.anuncios ?? []);
    })().catch(() => setLista([]));
  }, [perfil?.uid]);

  const filtrados = useMemo(
    () =>
      (lista ?? []).filter(
        (a) =>
          (!origem || a.ufOrigem === origem) &&
          (!destino || a.qualquerDestino || a.destinos.includes(destino)) &&
          (!tipo || a.veiculo === tipo) &&
          (!carroc || a.carroceria === carroc),
      ),
    [lista, origem, destino, tipo, carroc],
  );

  async function chamar(a: Anuncio) {
    const u = auth.currentUser;
    if (!u) return;
    setAbrindo(a.id);
    setAviso(null);
    const janela = window.open("", "_blank");
    try {
      const res = await fetch("/api/disponiveis/contato", {
        method: "POST",
        headers: { Authorization: `Bearer ${await u.getIdToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id: a.id }),
      });
      const d = (await res.json().catch(() => ({}))) as { link?: string; erro?: string };
      if (!res.ok || !d.link) throw new Error(d.erro ?? "Falha.");
      if (janela) janela.location.href = d.link;
      else window.location.href = d.link;
    } catch (e) {
      janela?.close();
      setAviso({ id: a.id, texto: e instanceof Error ? e.message : "Falha." });
    } finally {
      setAbrindo(null);
    }
  }

  if (!perfil) return null;

  return (
    <main className="container py-10">
      <CabecalhoPagina
        titulo="Caminhões disponíveis"
        descricao="Motoristas com o caminhão vazio, esperando carga. Chame direto no WhatsApp e combine o frete."
        acao={
          perfil.tipoConta === "motorista" ? (
            <Button asChild variant="primary" size="md">
              <Link href="/disponivel">
                <Truck className="size-4" /> Anunciar o meu
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Caminhão em" htmlFor="fO">
          <Select id="fO" value={origem} onChange={(e) => setOrigem(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Aceita ir para" htmlFor="fD">
          <Select id="fD" value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tipo" htmlFor="fT">
          <Select id="fT" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos</option>
            {VEICULOS_DISPONIVEL.map((v) => (
              <option key={v.id} value={v.id}>
                {v.rotulo}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Carroceria" htmlFor="fC">
          <Select id="fC" value={carroc} onChange={(e) => setCarroc(e.target.value)}>
            <option value="">Todas</option>
            {CARROCERIAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {lista === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : filtrados.length === 0 ? (
        <EstadoVazio
          icone={Truck}
          titulo="Nenhum caminhão disponível aqui agora"
          descricao="Publique o seu frete: os motoristas da rota recebem o aviso no celular."
          acao={
            perfil.tipoConta !== "motorista" ? (
              <Button asChild variant="primary" size="md">
                <Link href="/publicar">Publicar frete</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((a) => (
            <article
              key={a.id}
              className={
                a.pro
                  ? "surface premium-borda flex flex-col rounded-2xl p-5"
                  : "surface flex flex-col rounded-2xl p-5"
              }
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium">{a.nome}</span>
                {a.profissional && <SeloProfissional />}
                {a.verificado && <SeloVerificado />}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                {a.avaliacoes > 0 ? (
                  <span className="inline-flex items-center gap-0.5">
                    <Star className="size-3 fill-current text-[#e8a317]" />
                    {a.nota.toFixed(1).replace(".", ",")} ({a.avaliacoes})
                  </span>
                ) : (
                  <span>Sem avaliações ainda</span>
                )}
                <span>
                  {ROTULO_VEICULO[a.veiculo] ?? a.veiculo} {a.carroceria.toLowerCase()}
                </span>
                {a.capacidadeKg > 0 && <span>até {(a.capacidadeKg / 1000).toLocaleString("pt-BR")} t</span>}
              </p>

              <div className="mt-4 space-y-1">
                <p className="text-[15px]">
                  <span className="text-muted-foreground">Vazio em </span>
                  <span className="font-medium">
                    {a.cidadeOrigem} <span className="font-mono text-xs text-muted-foreground">{a.ufOrigem}</span>
                  </span>
                </p>
                <p className="text-[15px]">
                  <span className="text-muted-foreground">Aceita ir para </span>
                  <span className="font-medium">{a.qualquerDestino ? "qualquer estado" : a.destinos.join(", ")}</span>
                </p>
                <p className="text-sm text-muted-foreground">Saída a partir de {dataBR(a.saida)}</p>
              </div>
              {a.observacao && <p className="mt-3 text-sm text-foreground/80">“{a.observacao}”</p>}

              <div className="mt-auto flex items-center justify-end gap-1 pt-4">
                {!a.meu && <Denunciar tipo="usuario" alvoId={a.uid} />}
                {!a.meu && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => chamar(a)}
                    disabled={abrindo === a.id}
                    className="border-[#1f9d55]/40 text-[#157a41] hover:bg-[#1f9d55]/10"
                  >
                    {abrindo === a.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <IconeWhatsapp className="size-4" />
                    )}
                    Chamar no WhatsApp
                  </Button>
                )}
              </div>
              {aviso?.id === a.id && <p className="mt-2 text-right text-xs text-destructive">{aviso.texto}</p>}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
