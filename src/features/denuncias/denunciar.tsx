"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MOTIVOS_DENUNCIA, type MotivoDenuncia } from "@/config/denuncias";
import { cn } from "@/lib/utils";

async function enviarDenuncia(dados: {
  tipo: "frete" | "usuario";
  alvoId: string;
  motivo: MotivoDenuncia;
  detalhe: string;
}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Entre na sua conta para denunciar.");
  const res = await fetch("/api/denuncias", {
    method: "POST",
    headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
  const r = (await res.json().catch(() => ({}))) as { ok?: boolean; erro?: string };
  if (!res.ok || !r.ok) throw new Error(r.erro ?? "Não foi possível enviar a denúncia.");
}

/**
 * Botão discreto de denúncia. "icone" para cards claros, "claro" para o
 * cabeçalho escuro do chat.
 */
export function Denunciar({
  tipo,
  alvoId,
  variante = "icone",
}: {
  tipo: "frete" | "usuario";
  alvoId: string;
  variante?: "icone" | "claro";
}) {
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoDenuncia | null>(null);
  const [detalhe, setDetalhe] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  function fechar(v: boolean) {
    if (enviando) return;
    setAberto(v);
    if (!v) {
      setMotivo(null);
      setDetalhe("");
      setErro(null);
      setEnviado(false);
    }
  }

  async function enviar() {
    if (!motivo) return;
    setEnviando(true);
    setErro(null);
    try {
      await enviarDenuncia({ tipo, alvoId, motivo, detalhe });
      setEnviado(true);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao enviar.");
    } finally {
      setEnviando(false);
    }
  }

  const alvo = tipo === "frete" ? "este frete" : "esta pessoa";

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        title={tipo === "frete" ? "Denunciar frete" : "Denunciar"}
        aria-label={tipo === "frete" ? "Denunciar frete" : "Denunciar"}
        className={cn(
          "inline-flex items-center justify-center rounded-lg transition-colors",
          variante === "claro"
            ? "size-9 text-white/55 hover:bg-white/10 hover:text-white"
            : "size-9 text-muted-foreground/70 hover:bg-secondary hover:text-destructive",
        )}
      >
        <Flag className="size-4" />
      </button>

      <Dialog open={aberto} onOpenChange={fechar}>
        <DialogContent>
          {enviado ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="mx-auto size-10 text-trajetto" />
              <DialogTitle className="mt-3 font-display text-lg font-medium">Denúncia enviada</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-muted-foreground">
                A equipe do Trajjeto vai analisar. Quem foi denunciado não fica sabendo quem denunciou.
              </DialogDescription>
              <Button variant="outline" size="sm" className="mt-5" onClick={() => fechar(false)}>
                Fechar
              </Button>
            </div>
          ) : (
            <>
              <DialogTitle className="font-display text-lg font-medium">Denunciar {alvo}</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-muted-foreground">
                Nunca pague nada adiantado para conseguir um frete. Se algo parece errado, conte pra gente.
              </DialogDescription>
              <div className="mt-4 space-y-1.5">
                {MOTIVOS_DENUNCIA.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMotivo(m)}
                    className={cn(
                      "flex w-full items-center rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                      motivo === m
                        ? "border-carbon-900 bg-carbon-900 text-white"
                        : "border-foreground/[0.1] bg-card hover:border-foreground/25",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <Textarea
                value={detalhe}
                onChange={(e) => setDetalhe(e.target.value)}
                rows={3}
                maxLength={600}
                className="mt-3"
                placeholder="O que aconteceu? (opcional)"
              />
              {erro && <p className="mt-2 text-sm text-destructive">{erro}</p>}
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => fechar(false)}>
                  Cancelar
                </Button>
                <Button variant="destructive" size="sm" disabled={!motivo || enviando} onClick={enviar}>
                  {enviando && <Loader2 className="size-4 animate-spin" />}
                  Enviar denúncia
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
