"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, CircleAlert, Loader2 } from "lucide-react";
import type { DadosCnpj } from "@/lib/cnpj/consulta";

/**
 * Quando o documento digitado é um CNPJ, mostra o nome da empresa e a
 * situação na Receita, e devolve os dados para preencher o cadastro.
 */
export function InfoCnpj({ documento, onDados }: { documento: string; onDados?: (d: DadosCnpj) => void }) {
  const cnpj = (documento ?? "").replace(/\D/g, "");
  const [estado, setEstado] = useState<{ cnpj: string; dados?: DadosCnpj; erro?: string } | null>(null);

  useEffect(() => {
    if (cnpj.length !== 14) {
      setEstado(null);
      return;
    }
    let vivo = true;
    setEstado({ cnpj });
    fetch(`/api/cnpj?cnpj=${cnpj}`)
      .then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) }))
      .then(({ ok, j }) => {
        if (!vivo) return;
        if (ok) {
          setEstado({ cnpj, dados: j as DadosCnpj });
          onDados?.(j as DadosCnpj);
        } else setEstado({ cnpj, erro: j.erro ?? "Não foi possível consultar." });
      })
      .catch(() => vivo && setEstado({ cnpj, erro: "Sem conexão para consultar o CNPJ." }));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cnpj]);

  if (!estado) return null;
  if (!estado.dados && !estado.erro) {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Consultando o CNPJ na Receita…
      </p>
    );
  }
  if (estado.erro) {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-700">
        <CircleAlert className="size-3.5" /> {estado.erro}
      </p>
    );
  }
  const d = estado.dados!;
  return (
    <p className={`mt-1.5 flex items-start gap-1.5 text-xs ${d.ativa ? "text-trajetto" : "text-destructive"}`}>
      {d.ativa ? <BadgeCheck className="mt-px size-3.5 shrink-0" /> : <CircleAlert className="mt-px size-3.5 shrink-0" />}
      <span>
        {d.nomeFantasia || d.razaoSocial} · {d.municipio}/{d.uf} · Situação na Receita: {d.situacao}
      </span>
    </p>
  );
}
