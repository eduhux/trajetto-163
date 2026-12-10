"use client";

import { useState } from "react";
import { Loader2, Zap } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { IMPULSO } from "@/config/planos";
import { formatCurrencyBRL } from "@/lib/utils";
import type { FreteDoc } from "@/types";

/** Cria o pagamento do impulso no Mercado Pago e devolve o link para pagar. */
export async function iniciarImpulso(freteId: string): Promise<string> {
  const u = auth.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  const res = await fetch("/api/impulso", {
    method: "POST",
    headers: { Authorization: `Bearer ${await u.getIdToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ freteId }),
  });
  const d = (await res.json().catch(() => ({}))) as { initPoint?: string; erro?: string };
  if (!res.ok || !d.initPoint) throw new Error(d.erro ?? "Falha.");
  return d.initPoint;
}

/** Paga uma vez para deixar o frete no topo da busca e avisar os motoristas da rota. */
export function BotaoImpulsionar({ frete, grande = false }: { frete: FreteDoc; grande?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (frete.status !== "ativo") return null;
  if (frete.destaque) {
    return (
      <span
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-trajetto/30 bg-trajetto/10 px-3 text-xs font-medium text-trajetto"
        title="Seu plano Pro já deixa todos os seus fretes no topo da busca, sem pagar impulso."
      >
        <Zap className="size-3.5" /> No topo pelo plano Pro
      </span>
    );
  }
  const ate = typeof frete.destaqueAte === "number" && frete.destaqueAte > Date.now() ? frete.destaqueAte : null;

  async function pagar() {
    setErro(null);
    setIndo(true);
    try {
      window.location.href = await iniciarImpulso(frete.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
      setIndo(false);
    }
  }

  const fim = ate
    ? new Date(ate).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <>
      {fim ? (
        <Button variant="outline" size={grande ? "md" : "sm"} onClick={() => setAberto(true)}>
          <Zap className="size-4" /> No topo até {fim}
        </Button>
      ) : (
        <Button variant="premium" size={grande ? "lg" : "sm"} onClick={() => setAberto(true)}>
          <Zap className="size-4" /> Impulsionar por {formatCurrencyBRL(IMPULSO.preco)}
        </Button>
      )}
      <Dialog open={aberto} onOpenChange={(o) => !indo && setAberto(o)}>
        <DialogContent>
          <DialogTitle className="font-display text-lg font-medium">Impulsionar este frete</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-muted-foreground">
            Por {formatCurrencyBRL(IMPULSO.preco)}, o frete {frete.cidadeOrigem} → {frete.cidadeDestino} fica no topo da
            busca, com borda de destaque, por {IMPULSO.dias} dias
            {fim ? " a mais" : ""}. Os motoristas com alerta nessa rota recebem o aviso de frete urgente na hora.
          </DialogDescription>
          <p className="mt-3 text-xs text-muted-foreground">
            Pagamento único pelo Mercado Pago, no Pix ou no cartão. Sem assinatura. O destaque liga assim que o
            pagamento for aprovado.
          </p>
          {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" size="md" onClick={() => setAberto(false)} disabled={indo}>
              Agora não
            </Button>
            <Button variant="premium" size="md" onClick={pagar} disabled={indo}>
              {indo && <Loader2 className="size-4 animate-spin" />}
              Pagar {formatCurrencyBRL(IMPULSO.preco)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
