"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Timestamp } from "firebase/firestore";
import { FileDown, FileSpreadsheet, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import {
  baixarPlanilhaRealizados,
  baixarRelatorioRealizados,
} from "@/features/fretes/relatorio-realizados";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { isPremium } from "@/config/planos";
import { REGIMES, type RegimeTributario } from "@/config/tributos";
import { planoEfetivo } from "@/lib/assinaturas/vencimento";
import { lerRegimeSalvo, salvarRegime } from "@/features/tributos/regime-salvo";
import type { FreteDoc } from "@/types";

const selectCls =
  "h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm outline-none focus:border-trajetto";

function paraMs(v: FreteDoc["dataColeta"]): number {
  return v instanceof Timestamp ? v.toMillis() : typeof v === "number" ? v : 0;
}

function isoParaBR(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export function RelatorioDialog({
  open,
  onOpenChange,
  fretes,
  papel,
  nomePessoa,
  nomesPorFrete,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  fretes: FreteDoc[];
  papel: "cliente" | "motorista";
  nomePessoa: string;
  nomesPorFrete?: Record<string, string>;
}) {
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [contraparte, setContraparte] = useState("");
  const { perfil } = useAuth();
  const premium = perfil ? isPremium(planoEfetivo(perfil)) : false;
  const [comImpostos, setComImpostos] = useState(true);
  const [regime, setRegime] = useState<RegimeTributario>("regular");

  useEffect(() => {
    if (open && perfil?.uid) setRegime(lerRegimeSalvo(perfil.uid));
  }, [open, perfil?.uid]);

  const rotuloContraparte = papel === "motorista" ? "cliente" : "motorista";

  const nomeDoFrete = useMemo(
    () => (f: FreteDoc) =>
      papel === "motorista" ? f.clienteNome : (nomesPorFrete?.[f.id] ?? "Motorista"),
    [papel, nomesPorFrete],
  );

  const nomes = useMemo(() => {
    const set = new Set<string>();
    fretes.forEach((f) => set.add(nomeDoFrete(f)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [fretes, nomeDoFrete]);

  const filtrados = useMemo(() => {
    const deMs = de ? new Date(`${de}T00:00:00`).getTime() : -Infinity;
    const ateMs = ate ? new Date(`${ate}T23:59:59`).getTime() : Infinity;
    return fretes.filter((f) => {
      const ms = paraMs(f.dataColeta);
      if (ms < deMs || ms > ateMs) return false;
      if (contraparte && nomeDoFrete(f) !== contraparte) return false;
      return true;
    });
  }, [fretes, de, ate, contraparte, nomeDoFrete]);

  function periodo() {
    return de || ate
      ? `${de ? isoParaBR(de) : "início"} a ${ate ? isoParaBR(ate) : "hoje"}`
      : undefined;
  }

  function trocarRegime(r: RegimeTributario) {
    setRegime(r);
    salvarRegime(perfil?.uid, r);
  }

  function gerar() {
    baixarRelatorioRealizados(filtrados, nomePessoa, {
      papel,
      nomesPorFrete,
      periodoTexto: periodo(),
      tributos: premium && comImpostos ? { regime } : undefined,
    });
    onOpenChange(false);
  }

  function planilha() {
    baixarPlanilhaRealizados(filtrados, nomePessoa, {
      papel,
      nomesPorFrete,
      periodoTexto: periodo(),
      tributos: { regime },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
        <DialogTitle>Baixar relatório</DialogTitle>
        <DialogDescription>
          Filtre por período e por {rotuloContraparte}, ou deixe em branco para incluir tudo.
        </DialogDescription>

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="De" htmlFor="rel-de">
              <Input id="rel-de" type="date" value={de} onChange={(e) => setDe(e.target.value)} />
            </Field>
            <Field label="Até" htmlFor="rel-ate">
              <Input id="rel-ate" type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
            </Field>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium capitalize">{rotuloContraparte}</span>
            <select
              className={selectCls}
              value={contraparte}
              onChange={(e) => setContraparte(e.target.value)}
            >
              <option value="">Todos os {rotuloContraparte}s</option>
              {nomes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          {/* Para o contador (Premium) */}
          {premium ? (
            <div className="space-y-3 rounded-xl bg-secondary p-4">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={comImpostos}
                  onChange={(e) => setComImpostos(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-trajetto"
                />
                <span>
                  <span className="font-medium">Incluir CBS e IBS para o contador</span>
                  <span className="block text-xs text-muted-foreground">
                    Base de cálculo, CBS e IBS estimados de cada frete, pelo ano da coleta.
                  </span>
                </span>
              </label>
              {comImpostos && (
                <label className="block">
                  <span className="mb-1.5 block text-xs text-muted-foreground">
                    Quem emitiu a nota dos fretes
                  </span>
                  <select
                    className={selectCls}
                    value={regime}
                    onChange={(e) => trocarRegime(e.target.value as RegimeTributario)}
                  >
                    {REGIMES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.rotulo}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          ) : (
            <Link
              href="/planos"
              className="flex items-center justify-between gap-2 rounded-lg border border-rodovia/35 bg-rodovia/10 px-3 py-2.5 text-xs font-medium text-[#8a5d05] transition-colors hover:bg-rodovia/20"
            >
              <span className="flex items-center gap-1.5">
                <Lock className="size-3.5 shrink-0" />
                Relatório com CBS e IBS e planilha para o contador
              </span>
              <span className="shrink-0 rounded-md bg-rodovia-500 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                Premium
              </span>
            </Link>
          )}

          <p className="text-sm text-muted-foreground">
            {filtrados.length === 0
              ? "Nenhum frete nesse filtro."
              : `${filtrados.length} frete${filtrados.length > 1 ? "s" : ""} no relatório.`}
          </p>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" size="md" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            {premium && (
              <Button
                variant="outline"
                size="md"
                onClick={planilha}
                disabled={filtrados.length === 0}
              >
                <FileSpreadsheet className="size-4" /> Planilha
              </Button>
            )}
            <Button variant="primary" size="md" onClick={gerar} disabled={filtrados.length === 0}>
              <FileDown className="size-4" /> Gerar PDF
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
