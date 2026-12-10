"use client";

import { emDestaque } from "@/lib/fretes/destaque";
import { useEffect, useMemo, useRef, useState } from "react";
import { registrarVistos } from "@/features/fretes/lib/vistos";
import { PackageSearch, SearchX } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import { TelaCarregando } from "@/components/shared/loading";
import { CabecalhoPagina } from "@/components/shared/cabecalho-pagina";
import { EstadoVazio } from "@/components/shared/estado-vazio";
import { FreteCard } from "@/features/fretes/components/frete-card";
import { BotaoConversar } from "@/features/chat/components/botao-conversar";
import { BotaoWhatsapp } from "@/features/fretes/components/botao-whatsapp";
import { Denunciar } from "@/features/denuncias/denunciar";
import { CompartilharWhatsapp } from "@/components/shared/botao-compartilhar";
import { useAuthStore } from "@/stores";
import { auth } from "@/lib/firebase/client";
import {
  FiltrosFretes,
  FILTROS_PADRAO,
  type FiltrosFrete,
} from "@/features/fretes/components/filtros-fretes";
import { listarFretesAtivos } from "@/features/fretes/services/frete-service";
import type { FreteDoc } from "@/types";

const POR_PAGINA = 12;

function millis(v: unknown): number {
  if (v instanceof Timestamp) return v.toMillis();
  if (typeof v === "number") return v;
  return 0;
}

function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function FretesPage() {
  const meuUid = useAuthStore((st) => st.perfil?.uid);
  const [todos, setTodos] = useState<FreteDoc[] | null>(null);
  const [filtros, setFiltros] = useState<FiltrosFrete>(FILTROS_PADRAO);
  const [visiveis, setVisiveis] = useState(POR_PAGINA);
  const sentinelaRef = useRef<HTMLDivElement>(null);

  const ehMotorista = useAuthStore((st) => st.perfil?.tipoConta === "motorista");
  const [notas, setNotas] = useState<Record<string, { nota: number; total: number }>>({});
  const [profissionais, setProfissionais] = useState<Set<string>>(new Set());

  // Nota de pagador de cada cliente que aparece na lista.
  useEffect(() => {
    if (!todos?.length) return;
    const uids = [...new Set(todos.map((f) => f.clienteUid))];
    (async () => {
      const user = auth.currentUser;
      if (!user) return;
      const r = await fetch("/api/reputacao/clientes", {
        method: "POST",
        headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ uids }),
      });
      const d = (await r.json().catch(() => ({}))) as { notas?: typeof notas; profissionais?: string[] };
      setNotas(d.notas ?? {});
      setProfissionais(new Set(d.profissionais ?? []));
    })().catch(() => {});
  }, [todos]);

  // Link "Ver fretes de volta" (Viagens) chega com a origem na URL.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const origem = q.get("origem");
    if (origem) setFiltros((f) => ({ ...f, origem, cidadeOrigem: q.get("cidade") ?? "" }) as FiltrosFrete);
  }, []);

  useEffect(() => {
    listarFretesAtivos()
      .then(setTodos)
      .catch(() => setTodos([]));
  }, []);

  // Aplica filtros + ordenacao (tudo no cliente).
  const filtrados = useMemo(() => {
    if (!todos) return [];
    const busca = normalizar(filtros.busca.trim());
    const min = filtros.valorMin ? Number(filtros.valorMin) : null;
    const max = filtros.valorMax ? Number(filtros.valorMax) : null;

    const lista = todos.filter((f) => {
      if (filtros.origem && f.estadoOrigem !== filtros.origem) return false;
      if (filtros.destino && f.estadoDestino !== filtros.destino) return false;
      if (filtros.cidadeOrigem && f.cidadeOrigem !== filtros.cidadeOrigem) return false;
      if (filtros.cidadeDestino && f.cidadeDestino !== filtros.cidadeDestino) return false;
      if (filtros.urgencia && f.urgencia !== filtros.urgencia) return false;
      if (filtros.veiculo && f.veiculos?.length && !f.veiculos.includes(filtros.veiculo)) return false;
      if (min !== null && f.valorFrete < min) return false;
      if (max !== null && f.valorFrete > max) return false;
      if (busca) {
        const alvo = normalizar(
          `${f.cidadeOrigem} ${f.cidadeDestino} ${f.descricaoCarga}`,
        );
        if (!alvo.includes(busca)) return false;
      }
      return true;
    });

    lista.sort((a, b) => {
      switch (filtros.ordenacao) {
        case "recentes":
          return millis(b.criadoEm) - millis(a.criadoEm);
        case "maior_valor":
          return b.valorFrete - a.valorFrete;
        case "menor_valor":
          return a.valorFrete - b.valorFrete;
        case "destaque":
        default:
          if (emDestaque(a) !== emDestaque(b)) return emDestaque(a) ? -1 : 1;
          return millis(b.criadoEm) - millis(a.criadoEm);
      }
    });
    return lista;
  }, [todos, filtros]);

  // Sempre que os filtros mudam, volta para a primeira "pagina".
  useEffect(() => {
    setVisiveis(POR_PAGINA);
  }, [filtros]);

  // Rolagem infinita: carrega mais quando a sentinela aparece.
  useEffect(() => {
    const el = sentinelaRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisiveis((v) => Math.min(v + POR_PAGINA, filtrados.length));
        }
      },
      { rootMargin: "200px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [filtrados.length]);

  const mostrados = filtrados.slice(0, visiveis);

  // Conta quem viu cada frete na busca (o anunciante vê esse número em Meus fretes).
  useEffect(() => {
    if (mostrados.length) registrarVistos(mostrados.map((f) => f.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mostrados.map((f) => f.id).join(",")]);
  const temMais = visiveis < filtrados.length;

  return (
    <main className="container py-10">
      <CabecalhoPagina
        titulo="Fretes disponíveis"
        descricao="Carga pesada esperando carreta em todo o Brasil."
      />

      {todos === null ? (
        <TelaCarregando texto="Buscando fretes..." />
      ) : todos.length === 0 ? (
        <EstadoVazio
          icone={PackageSearch}
          titulo="Ainda não há fretes publicados"
          descricao="Novas cargas aparecem aqui assim que forem publicadas."
        />
      ) : (
        <>
          <div className="mt-6">
            <FiltrosFretes valor={filtros} onChange={setFiltros} />
          </div>

          <p className="mt-5 text-sm text-muted-foreground">
            {filtrados.length === 0
              ? "Nenhum frete encontrado com esses filtros."
              : `${filtrados.length} frete${filtrados.length > 1 ? "s" : ""} encontrado${filtrados.length > 1 ? "s" : ""}.`}
          </p>

          {filtrados.length === 0 ? (
            <EstadoVazio
              icone={SearchX}
              titulo="Nenhum frete com esses filtros"
              descricao="Tente mudar o valor, a urgência ou a rota."
            />
          ) : (
            <>
              <div className="mt-4 grade-fretes grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {mostrados.map((f) => (
                  <FreteCard
                    key={f.id}
                    frete={f}
                    pagador={notas[f.clienteUid] ?? null}
                    profissional={profissionais.has(f.clienteUid)}
                    mostrarLucro={ehMotorista}
                    acao={
                      <span className="flex flex-wrap items-center justify-end gap-1">
                        <CompartilharWhatsapp frete={{ ...f, id: f.id }} />
                        {f.clienteUid !== meuUid && <Denunciar tipo="frete" alvoId={f.id} />}
                        <BotaoWhatsapp frete={f} />
                        <BotaoConversar frete={f} />
                      </span>
                    }
                  />
                ))}
              </div>
              {temMais && (
                <div ref={sentinelaRef} className="py-8 text-center text-sm text-muted-foreground">
                  Carregando mais...
                </div>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
