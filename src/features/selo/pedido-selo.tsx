"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { SeloProfissional } from "@/components/shared/selo-profissional";

interface Situacao {
  status: "pendente" | "aprovado" | "recusado" | null;
  motivo: string | null;
  ativo: boolean;
}

async function chamar(metodo: "GET" | "POST", corpo?: object) {
  const user = auth.currentUser;
  if (!user) throw new Error("Entre na sua conta.");
  const res = await fetch("/api/selo", {
    method: metodo,
    headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const d = (await res.json().catch(() => ({}))) as Situacao & { erro?: string };
  if (!res.ok) throw new Error(d.erro ?? "Falha.");
  return d;
}

/** Cartão do Selo Profissional na página da assinatura (só para quem é Pro). */
export function PedidoSelo({ motorista }: { motorista: boolean }) {
  const [s, setS] = useState<Situacao | null>(null);
  const [rntrc, setRntrc] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    chamar("GET").then(setS).catch(() => setS({ status: null, motivo: null, ativo: false }));
  }, []);
  useEffect(carregar, [carregar]);

  async function pedir() {
    setErro(null);
    setEnviando(true);
    try {
      await chamar("POST", motorista ? { rntrc } : {});
      carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha.");
    } finally {
      setEnviando(false);
    }
  }

  if (!s) return null;

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium">Selo Profissional</p>
        {s.ativo && <SeloProfissional />}
      </div>

      {s.status === "aprovado" ? (
        <p className="mt-1 text-sm text-muted-foreground">
          Aprovado. O selo aparece {motorista ? "para quem anuncia frete" : "nos seus fretes"} enquanto o plano Pro estiver
          ativo.
        </p>
      ) : s.status === "pendente" ? (
        <p className="mt-1 text-sm text-muted-foreground">
          Pedido em análise. A equipe confere {motorista ? "o RNTRC na ANTT" : "o CNPJ na Receita"} e você recebe um aviso.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            {motorista
              ? "Mostre que você roda regularizado. A equipe confere o seu RNTRC na consulta pública da ANTT."
              : "Mostre que a empresa é séria. Conferimos o CNPJ do seu cadastro na Receita Federal na hora: se estiver ativo, o selo sai na mesma hora."}
          </p>
          {s.status === "recusado" && s.motivo && (
            <p className="mt-2 text-sm text-destructive">Último pedido recusado: {s.motivo}</p>
          )}
          {motorista && (
            <Field label="RNTRC" htmlFor="rntrc" hint="O número do registro na ANTT, só os números." className="mt-4">
              <Input
                id="rntrc"
                inputMode="numeric"
                maxLength={12}
                value={rntrc}
                onChange={(e) => setRntrc(e.target.value.replace(/\D/g, ""))}
                placeholder="Ex.: 012345678"
              />
            </Field>
          )}
          <Button variant="primary" size="md" className="mt-4" disabled={enviando} onClick={pedir}>
            {enviando && <Loader2 className="size-4 animate-spin" />}
            {motorista ? "Pedir o selo" : "Conferir CNPJ e ativar o selo"}
          </Button>
          {erro && <p className="mt-2 text-sm text-destructive">{erro}</p>}
        </>
      )}
    </div>
  );
}
