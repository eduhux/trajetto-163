"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { Scale } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { COLLECTIONS } from "@/lib/firebase/collections";
import { kmEstimado, estimarViagem, eixosPeloPeso, eixosDoVeiculo } from "@/lib/rotas/estimativa";
import type { Eixos } from "@/config/custos-viagem";
import { formatCurrencyBRL } from "@/lib/utils";
import { lerValorDigitado } from "@/features/tributos/regime-salvo";

interface Faixa {
  qtd: number;
  min: number;
  max: number;
  media: number;
}

/**
 * Ajuda o anunciante a pôr um valor justo: piso ANTT da rota e quanto
 * fretes parecidos pagaram no Trajjeto.
 */
export function PrecoReferencia({
  ufOrigem,
  cidadeOrigem,
  ufDestino,
  cidadeDestino,
  valorDigitado,
  pesoKg,
  veiculos,
}: {
  ufOrigem?: string;
  cidadeOrigem?: string;
  ufDestino?: string;
  cidadeDestino?: string;
  valorDigitado?: string;
  pesoKg?: number;
  veiculos?: string[];
}) {
  const [faixa, setFaixa] = useState<Faixa | null>(null);
  const pronto = !!(ufOrigem && cidadeOrigem && ufDestino && cidadeDestino);

  useEffect(() => {
    setFaixa(null);
    if (!pronto) return;
    let vivo = true;
    getDocs(
      query(
        collection(db, COLLECTIONS.fretes),
        where("cidadeOrigem", "==", cidadeOrigem),
        where("cidadeDestino", "==", cidadeDestino),
        limit(60),
      ),
    )
      .then((s) => {
        const valores = s.docs
          .map((d) => d.data())
          .filter((f) => f.estadoOrigem === ufOrigem && f.estadoDestino === ufDestino && !f.valorACombinar)
          .map((f) => Number(f.valorFrete) || 0)
          .filter((v) => v > 0)
          .sort((a, b) => a - b);
        if (!vivo) return;
        // Corta os extremos quando há fretes suficientes.
        const uteis = valores.length >= 6 ? valores.slice(1, -1) : valores;
        setFaixa(
          uteis.length
            ? {
                qtd: valores.length,
                min: uteis[0],
                max: uteis[uteis.length - 1],
                media: uteis.reduce((s, v) => s + v, 0) / uteis.length,
              }
            : { qtd: 0, min: 0, max: 0, media: 0 },
        );
      })
      .catch(() => vivo && setFaixa({ qtd: 0, min: 0, max: 0, media: 0 }));
    return () => {
      vivo = false;
    };
  }, [pronto, ufOrigem, cidadeOrigem, ufDestino, cidadeDestino]);

  if (!pronto) return null;
  const km = kmEstimado(ufOrigem!, cidadeOrigem!, ufDestino!, cidadeDestino!);
  if (!km) return null;

  const valor = lerValorDigitado(valorDigitado ?? "");
  const porVeiculo = !!veiculos?.length;
  const eixos = porVeiculo
    ? (Math.min(...veiculos!.map((v) => eixosDoVeiculo(v))) as Eixos)
    : eixosPeloPeso(pesoKg);
  const est = estimarViagem(km, eixos, valor > 0 ? valor : null);

  return (
    <div className="rounded-xl border border-foreground/[0.08] bg-card p-4 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Scale className="size-4 text-trajetto" />
        Preço de referência
        <span className="font-mono text-xs font-normal text-muted-foreground">cerca de {km.toLocaleString("pt-BR")} km</span>
      </p>
      <dl className="mt-3 space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">
            Piso mínimo ANTT ({eixos} eixos{porVeiculo ? ", pelo caminhão" : pesoKg ? ", pelo peso" : ""})
          </dt>
          <dd className="tabular font-mono font-medium">{formatCurrencyBRL(est.piso)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">
            {faixa === null
              ? "Fretes parecidos no Trajjeto"
              : faixa.qtd >= 2
                ? `${faixa.qtd} fretes nessa rota pagaram`
                : "Fretes parecidos no Trajjeto"}
          </dt>
          <dd className="tabular font-mono font-medium">
            {faixa === null
              ? <span className="esqueleto inline-block h-3.5 w-28 align-middle" aria-label="Carregando" />
              : faixa.qtd >= 2
                ? `${formatCurrencyBRL(faixa.min)} a ${formatCurrencyBRL(faixa.max)}`
                : "ainda poucos dados"}
          </dd>
        </div>
      </dl>
      {est.situacao === "abaixo" && (
        <p className="mt-3 rounded-lg bg-[#f2b134]/15 px-3 py-2 text-xs text-[#8a5a06]">
          Esse valor está abaixo do piso da ANTT para a rota. Pagar abaixo do piso pode gerar multa para quem
          contrata, e os motoristas tendem a recusar.
        </p>
      )}
      {est.situacao === "bom" && (
        <p className="mt-3 text-xs text-[#15803d]">Valor acima do piso. Bom para atrair motorista rápido.</p>
      )}
    </div>
  );
}
