"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2, MessageSquare, Star, Users } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SeloVerificado } from "@/components/shared/selo-verificado";
import { SeloProfissional } from "@/components/shared/selo-profissional";
import { IconeWhatsapp } from "./botao-whatsapp";

interface Interessado {
  uid: string;
  nome: string;
  whatsapp: string | null;
  canais: ("whatsapp" | "chat")[];
  conversaId: string | null;
  verificado: boolean;
  profissional: boolean;
  pro: boolean;
  nota: number;
  avaliacoes: number;
  placa: string;
  veiculo: string;
}

const VEICULO: Record<string, string> = {
  carreta: "Carreta",
  caminhao_truck: "Truck",
  caminhao_toco: "Toco",
  caminhao_3_4: "3/4",
  van: "Van",
  utilitario: "Utilitário",
  carro: "Carro",
  moto: "Moto",
};

async function token() {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  return u.getIdToken();
}

/**
 * Lista de motoristas que chamaram sobre o frete (WhatsApp ou chat). Quem
 * anunciou fecha o frete com um deles aqui; daí o motorista marca as etapas.
 */
export function InteressadosDialog({
  freteId,
  total,
  onMudou,
}: {
  freteId: string;
  total: number;
  onMudou?: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [lista, setLista] = useState<Interessado[] | null>(null);
  const [fechadoCom, setFechadoCom] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const res = await fetch(`/api/interessados?freteId=${encodeURIComponent(freteId)}`, {
        headers: { Authorization: `Bearer ${await token()}` },
      });
      const d = (await res.json().catch(() => ({}))) as {
        interessados?: Interessado[];
        fechadoCom?: string | null;
        erro?: string;
      };
      if (!res.ok) throw new Error(d.erro ?? "Falha.");
      setLista(d.interessados ?? []);
      setFechadoCom(d.fechadoCom ?? null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
      setLista([]);
    }
  }, [freteId]);

  useEffect(() => {
    if (aberto) carregar();
  }, [aberto, carregar]);

  async function fechar(uid: string | null, desfazer = false) {
    setOcupado(uid ?? "desfazer");
    setErro(null);
    try {
      const res = await fetch("/api/entrega", {
        method: "POST",
        headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
        body: JSON.stringify(desfazer ? { freteId, desfazer: true } : { freteId, fecharCom: uid }),
      });
      const d = (await res.json().catch(() => ({}))) as { erro?: string };
      if (!res.ok) throw new Error(d.erro ?? "Falha.");
      await carregar();
      onMudou?.();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setOcupado(null);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAberto(true)}>
        <Users className="size-4" /> Interessados{total > 0 ? ` (${total})` : ""}
      </Button>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogTitle className="font-display text-lg font-medium">Motoristas interessados</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">
            Combinou com um deles? Toque em &quot;Fechei com ele&quot;. Ele marca a coleta, a viagem e a entrega, e você
            acompanha no mapa.
          </DialogDescription>

          {lista === null ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : lista.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Ninguém chamou ainda. Os motoristas da rota já receberam o aviso do frete.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {lista.map((m) => {
                const fechado = fechadoCom === m.uid;
                return (
                  <li
                    key={m.uid}
                    className={
                      fechado
                        ? "rounded-xl border border-trajetto/40 bg-trajetto/[0.06] p-3"
                        : "rounded-xl border border-foreground/[0.08] p-3"
                    }
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium">{m.nome}</span>
                      {m.profissional && <SeloProfissional />}
                      {m.verificado && <SeloVerificado />}
                      {m.pro && !m.profissional && (
                        <span className="selo-premium rounded-md px-1.5 py-0.5 text-[11px] font-semibold">Pro</span>
                      )}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      {m.avaliacoes > 0 ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="size-3 fill-current text-[#e8a317]" />
                          {m.nota.toFixed(1).replace(".", ",")} ({m.avaliacoes})
                        </span>
                      ) : (
                        <span>Sem avaliações ainda</span>
                      )}
                      {m.veiculo && <span>{VEICULO[m.veiculo] ?? m.veiculo}</span>}
                      {m.placa && <span className="font-mono">{m.placa}</span>}
                      <span>Chamou pelo {m.canais.includes("whatsapp") ? "WhatsApp" : "chat"}</span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.whatsapp && (
                        <Button asChild variant="outline" size="sm">
                          <a href={m.whatsapp} target="_blank" rel="noopener noreferrer">
                            <IconeWhatsapp className="size-4" /> WhatsApp
                          </a>
                        </Button>
                      )}
                      {m.conversaId && (
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/mensagens/${m.conversaId}`}>
                            <MessageSquare className="size-4" /> Chat
                          </Link>
                        </Button>
                      )}
                      {fechado ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-sm font-medium text-trajetto">
                            <Check className="size-4" /> Fechado com ele
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!!ocupado}
                            onClick={() => fechar(null, true)}
                          >
                            {ocupado === "desfazer" && <Loader2 className="size-4 animate-spin" />}
                            Desfazer
                          </Button>
                        </>
                      ) : (
                        !fechadoCom && (
                          <Button variant="primary" size="sm" disabled={!!ocupado} onClick={() => fechar(m.uid)}>
                            {ocupado === m.uid && <Loader2 className="size-4 animate-spin" />}
                            Fechei com ele
                          </Button>
                        )
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
