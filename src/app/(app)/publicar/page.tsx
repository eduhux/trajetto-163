"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Repeat } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { PublicarFreteForm } from "@/features/fretes/components/publicar-frete-form";
import { buscarFrete } from "@/features/fretes/services/frete-service";
import { EsqueletoFormulario } from "@/components/shared/esqueletos";
import type { FreteDoc } from "@/types";

function Conteudo() {
  const { perfil } = useAuth();
  const ehMotorista = perfil?.tipoConta === "motorista";
  const copiar = useSearchParams().get("copiar");
  const [modelo, setModelo] = useState<FreteDoc | null | undefined>(copiar ? undefined : null);

  // "Repetir frete": só copia um frete do próprio usuário.
  useEffect(() => {
    if (!copiar || !perfil) return;
    buscarFrete(copiar)
      .then((f) => setModelo(f && f.clienteUid === perfil.uid ? f : null))
      .catch(() => setModelo(null));
  }, [copiar, perfil]);

  return (
    <main className="container max-w-2xl py-10">
      <h1 className="font-display text-3xl font-medium tracking-tight">
        {modelo ? "Repetir frete" : "Publicar frete"}
      </h1>
      <p className="mt-1 text-muted-foreground">
        Preencha os dados da carga. Os motoristas da rota recebem o aviso no celular.
      </p>

      {ehMotorista ? (
        <div className="surface mt-6 rounded-2xl p-5 text-sm text-muted-foreground">
          Sua conta é de motorista. A publicação de fretes é para clientes que
          precisam enviar carga. Use a busca para encontrar cargas disponíveis.
        </div>
      ) : modelo === undefined ? (
        <div className="mt-6"><EsqueletoFormulario comCabecalho={false} /></div>
      ) : (
        <>
          {modelo && (
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-trajetto/20 bg-trajetto/[0.06] px-4 py-3 text-sm">
              <Repeat className="size-4 shrink-0 text-trajetto" />
              Copiamos os dados do frete anterior. Confira o valor e escolha a nova data de coleta.
            </div>
          )}
          <div className="surface mt-6 rounded-2xl p-5 sm:p-7">
            <PublicarFreteForm key={modelo?.id ?? "novo"} modelo={modelo ?? undefined} />
          </div>
        </>
      )}
    </main>
  );
}

export default function PublicarPage() {
  return (
    <Suspense fallback={<EsqueletoFormulario />}>
      <Conteudo />
    </Suspense>
  );
}
