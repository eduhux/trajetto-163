"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, Check, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { CadastroClienteForm } from "@/features/auth/components/cadastro-cliente-form";
import { CadastroMotoristaForm } from "@/features/auth/components/cadastro-motorista-form";
import type { TipoConta } from "@/types";

function CadastroConteudo() {
  const params = useSearchParams();
  const tipoInicial: TipoConta =
    params.get("tipo") === "motorista" ? "motorista" : "cliente";
  const [tipo, setTipo] = useState<TipoConta>(tipoInicial);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-medium tracking-tight">Criar conta</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tipo === "cliente"
            ? "Publique fretes de graça e feche direto com o motorista no WhatsApp, sem comissão."
            : "Receba alerta de frete na sua rota e anuncie quando estiver vazio. Sem comissão."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(
          [
            { t: "cliente", icone: Building2, titulo: "Tenho carga", desc: "Indústria, distribuidora, transportadora ou produtor" },
            { t: "motorista", icone: Truck, titulo: "Sou caminhoneiro", desc: "Autônomo ou frotista, do toco ao rodotrem" },
          ] as const
        ).map(({ t, icone: Icone, titulo, desc }) => {
          const ativo = tipo === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTipo(t)}
              aria-pressed={ativo}
              className={cn(
                "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors",
                ativo
                  ? "border-trajetto/60 bg-secondary"
                  : "border-border bg-secondary/30 hover:border-trajetto/30",
              )}
            >
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg",
                  ativo ? "bg-trajetto/20 text-trajetto" : "bg-secondary text-muted-foreground",
                )}
              >
                <Icone className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">{titulo}</span>
                <span className="block text-xs text-muted-foreground">{desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-secondary/40 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {tipo === "cliente" ? "Com a conta de quem tem carga você" : "Com a conta de caminhoneiro você"}
        </p>
        <ul className="mt-2.5 space-y-2 text-sm">
          {(tipo === "cliente"
            ? [
                "Publica fretes de graça e vê quem se interessou",
                "Encontra caminhões vazios na sua região e chama no WhatsApp",
                "Acompanha a entrega no mapa e avalia o motorista",
              ]
            : [
                "Busca fretes pela sua rota e pelo seu tipo de caminhão",
                "Recebe alerta quando sai frete novo na sua rota",
                "Anuncia que está vazio e acha frete de volta",
              ]
          ).map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-trajetto" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          {tipo === "cliente"
            ? "Não é você? Se você dirige o caminhão, escolha Sou caminhoneiro."
            : "Não é você? Se você tem carga para enviar, escolha Tenho carga."}
        </p>
      </div>

      {tipo === "cliente" ? <CadastroClienteForm /> : <CadastroMotoristaForm />}

      <p className="text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-medium text-trajetto hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}

export default function CadastroPage() {
  return (
    <Suspense fallback={null}>
      <CadastroConteudo />
    </Suspense>
  );
}
