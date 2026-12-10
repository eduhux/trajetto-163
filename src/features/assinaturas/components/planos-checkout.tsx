"use client";

import { useState } from "react";
import { Check, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { iniciarAssinatura } from "@/features/assinaturas/services/assinatura-service";
import { BENEFICIOS_PRO, PRECOS, isPremium, nomePro, rotuloDoPlano } from "@/config/planos";
import { formatCurrencyBRL } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CartaoHolo } from "@/components/shared/cartao-holo";

type PlanoPago = "premium_mensal" | "premium_anual";

export function PlanosCheckout() {
  const { perfil } = useAuth();
  const [processando, setProcessando] = useState<PlanoPago | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const jaPremium = perfil ? isPremium(perfil.plano) : false;
  const tipo = perfil?.tipoConta === "motorista" ? "motorista" : "cliente";
  const precos = PRECOS[tipo];
  const CARDS: { id: PlanoPago; periodo: string; preco: number; selo?: string; destaque?: boolean; beneficios: string[] }[] = [
    {
      id: "premium_mensal",
      periodo: "por mês",
      preco: precos.mensal,
      destaque: true,
      beneficios: BENEFICIOS_PRO[tipo],
    },
    {
      id: "premium_anual",
      periodo: "por ano",
      preco: precos.anual,
      selo: "2 meses grátis",
      beneficios: [
        `Tudo do ${nomePro(tipo)}`,
        `Equivale a ${formatCurrencyBRL(precos.anual / 12)} por mês`,
        "Sem reajuste durante o ano",
      ],
    },
  ];

  async function assinar(plano: PlanoPago) {
    setErro(null);
    setProcessando(plano);
    try {
      await iniciarAssinatura(plano); // redireciona para o Mercado Pago
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao iniciar o pagamento.");
      setProcessando(null);
    }
  }

  return (
    <div>
      {jaPremium && (
        <div className="mb-6 rounded-xl border border-trajetto/30 bg-trajetto/10 p-4 text-sm text-trajetto">
          Seu plano {rotuloDoPlano(perfil!.plano, perfil!.tipoConta)} está ativo.
        </div>
      )}
      {erro && (
        <div className="mb-6 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {CARDS.map((c) => {
          const Cartao = c.destaque ? CartaoHolo : "div";
          return (
          <Cartao
            key={c.id}
            className={cn(
              "relative flex flex-col rounded-2xl bg-card p-7",
              c.destaque ? "" : "border border-border",
            )}
          >
            {c.selo && (
              <div className="absolute right-6 top-6">
                {c.destaque ? (
                  <span className="selo-premium inline-flex rounded-md px-2 py-0.5 text-xs font-semibold">
                    {c.selo}
                  </span>
                ) : (
                  <Badge variant="outline" className="font-mono">
                    {c.selo}
                  </Badge>
                )}
              </div>
            )}
            <h3 className="text-base font-semibold">{rotuloDoPlano(c.id, tipo)}</h3>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold">
                {formatCurrencyBRL(c.preco)}
              </span>
              <span className="text-sm text-muted-foreground">/ {c.periodo}</span>
            </div>

            <Button
              variant={c.destaque ? "premium" : "outline"}
              size="md"
              className="mt-6 w-full"
              disabled={!!processando || jaPremium}
              onClick={() => assinar(c.id)}
            >
              {processando === c.id && <Loader2 className="animate-spin" />}
              {jaPremium ? "Plano ativo" : "Assinar"}
            </Button>

            <ul className="mt-7 space-y-3">
              {c.beneficios.map((b) => (
                <li key={b} className="flex gap-2.5 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-trajetto" />
                  <span className="text-muted-foreground">{b}</span>
                </li>
              ))}
            </ul>
          </Cartao>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Pagamento processado com segurança pelo Mercado Pago. Você pode cancelar
        quando quiser.
      </p>
    </div>
  );
}
