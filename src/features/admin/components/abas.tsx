"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  BadgeCheck,
  Check,
  Crown,
  Eye,
  EyeOff,
  Gift,
  Loader2,
  MessageCircle,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { SeloVerificado } from "@/components/shared/selo-verificado";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import type {
  AcaoAdmin,
  AdminAssinante,
  AdminDenuncia,
  AdminFrete,
  AdminLog,
  AdminMotorista,
  AdminSelo,
  AdminUsuario,
} from "@/features/admin/services/admin-service";
import {
  cnhValida,
  combina,
  documentoValido,
  formatarDocumento,
  formatarTelefone,
  linkWhatsappVerificacao,
  mascararCnh,
  mascararDocumento,
  mascararEmail,
  mascararTelefone,
  placaValida,
  telefoneValido,
} from "@/features/admin/lib/dados";
import { BarraFiltro, Cartao, DialogoTexto, Vazio } from "./comuns";

export type AbaAdmin =
  | "motoristas"
  | "assinantes"
  | "denuncias"
  | "fretes"
  | "usuarios"
  | "historico"
  | "selos"
  | "suporte";

export type Executar = (
  tipo: AcaoAdmin,
  id: string,
  extra?: { dias?: number; motivo?: string },
) => Promise<void>;

const nomePlano = (p: string) =>
  p === "premium_anual" ? "Pro Anual" : p === "premium_mensal" ? "Pro Mensal" : "Gratuito";

/* ------------------------------------------------------------------ */
/* Dados pessoais mascarados, com "ver" que fica registrado            */
/* ------------------------------------------------------------------ */

function useRevelar(executar: Executar) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  function alternar(uid: string) {
    setAbertos((s) => {
      const n = new Set(s);
      if (n.has(uid)) n.delete(uid);
      else {
        n.add(uid);
        // Registra no histórico que os dados completos foram abertos.
        executar("dados_ver", uid).catch(() => {});
      }
      return n;
    });
  }
  return { abertos, alternar };
}

function BotaoRevelar({ aberto, onClick }: { aberto: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      {aberto ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      {aberto ? "Esconder dados" : "Ver dados completos"}
    </button>
  );
}

function Dado({ rotulo, valor, ok = true }: { rotulo: string; valor: string; ok?: boolean }) {
  return (
    <div className="flex min-w-0 items-baseline gap-1.5">
      <dt className="shrink-0 text-muted-foreground">{rotulo}</dt>
      <dd className="tabular truncate text-foreground/85">{valor || "não informado"}</dd>
      {!ok && valor && (
        <span
          title="Formato inválido"
          className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#f2b134]/15 px-1 text-[10px] font-medium text-[#a8700a]"
        >
          <AlertTriangle className="size-3" />
          conferir
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Motoristas                                                          */
/* ------------------------------------------------------------------ */

const MOTIVOS_RECUSA = [
  "CNH ilegível ou vencida",
  "Placa não confere com o documento",
  "Dados não conferem",
  "Não respondeu ao pedido de documentos",
];

export function AbaMotoristas({
  lista,
  executar,
}: {
  lista: AdminMotorista[];
  executar: Executar;
}) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"pendentes" | "verificados" | "recusados" | "todos">("pendentes");
  const [recusando, setRecusando] = useState<AdminMotorista | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const { abertos, alternar } = useRevelar(executar);

  const qtd = {
    pendentes: lista.filter((m) => !m.verificado && !m.recusado).length,
    verificados: lista.filter((m) => m.verificado).length,
    recusados: lista.filter((m) => m.recusado).length,
    todos: lista.length,
  };
  const filtrados = lista.filter(
    (m) =>
      (filtro === "todos" ||
        (filtro === "pendentes" && !m.verificado && !m.recusado) ||
        (filtro === "verificados" && m.verificado) ||
        (filtro === "recusados" && m.recusado)) &&
      combina(busca, m.nomeCompleto, m.email, m.documento, m.placa, m.cidade, m.telefone),
  );

  async function rodar(tipo: AcaoAdmin, m: AdminMotorista, pergunta?: string) {
    if (pergunta && !window.confirm(pergunta)) return;
    setOcupado(m.uid + tipo);
    try {
      await executar(tipo, m.uid);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="space-y-3">
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Nome, CPF, placa, cidade ou e-mail"
        filtros={[
          { id: "pendentes", rotulo: "Para conferir", qtd: qtd.pendentes },
          { id: "verificados", rotulo: "Verificados", qtd: qtd.verificados },
          { id: "recusados", rotulo: "Recusados", qtd: qtd.recusados },
          { id: "todos", rotulo: "Todos", qtd: qtd.todos },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtrados.length}
      />
      <p className="text-sm text-muted-foreground">
        Peça a foto da CNH e do documento do veículo pelo WhatsApp e confira antes de verificar. O
        selo aparece para os clientes no chat.
      </p>
      {filtrados.length === 0 && <Vazio>Nenhum motorista aqui.</Vazio>}
      {filtrados.map((m) => {
        const ver = abertos.has(m.uid);
        const zap = linkWhatsappVerificacao(m.nomeCompleto, m.telefone, m.placa);
        return (
          <Cartao key={m.uid}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{m.nomeCompleto}</span>
                {m.verificado ? (
                  <SeloVerificado />
                ) : m.recusado ? (
                  <Badge variant="destructive">Recusado</Badge>
                ) : (
                  <Badge variant="rodovia">Para conferir</Badge>
                )}
                <span className="font-mono text-[11px] text-muted-foreground">
                  desde {formatDateBR(m.criadoEm)}
                </span>
              </div>
              <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <Dado
                  rotulo="CPF/CNPJ"
                  valor={ver ? formatarDocumento(m.documento) : mascararDocumento(m.documento)}
                  ok={documentoValido(m.documento)}
                />
                <Dado
                  rotulo="Telefone"
                  valor={ver ? formatarTelefone(m.telefone) : mascararTelefone(m.telefone)}
                  ok={telefoneValido(m.telefone)}
                />
                <Dado
                  rotulo="CNH"
                  valor={`${ver ? m.cnhNumero : mascararCnh(m.cnhNumero)} · cat. ${m.cnhCategoria || "?"}`}
                  ok={cnhValida(m.cnhNumero)}
                />
                <Dado rotulo="Placa" valor={m.placa.toUpperCase()} ok={placaValida(m.placa)} />
                <Dado
                  rotulo="Veículo"
                  valor={`${m.tipoVeiculo || "?"} · ${m.capacidadeCargaKg.toLocaleString("pt-BR")} kg`}
                />
                <Dado rotulo="Cidade" valor={`${m.cidade}/${m.estado}`} />
              </dl>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="truncate text-xs text-muted-foreground/80">
                  {ver ? m.email : mascararEmail(m.email)}
                </span>
                <BotaoRevelar aberto={ver} onClick={() => alternar(m.uid)} />
              </div>
              {m.recusado && m.motivoRecusa && (
                <p className="mt-2 text-xs text-destructive">Motivo da recusa: {m.motivoRecusa}</p>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
              {!m.verificado && zap && (
                <Button asChild variant="outline" size="sm">
                  <a href={zap} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" />
                    Pedir documentos
                  </a>
                </Button>
              )}
              {m.verificado ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  disabled={ocupado === m.uid + "motorista_desverificar"}
                  onClick={() => rodar("motorista_desverificar", m, `Tirar o selo de verificado de ${m.nomeCompleto}?`)}
                >
                  {ocupado === m.uid + "motorista_desverificar" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                  Tirar selo
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={ocupado === m.uid + "motorista_verificar"}
                    onClick={() => rodar("motorista_verificar", m, `Confirmar que você conferiu os documentos de ${m.nomeCompleto} e dar o selo de verificado?`)}
                  >
                    {ocupado === m.uid + "motorista_verificar" ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-4" />}
                    Verificar
                  </Button>
                  {!m.recusado && (
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setRecusando(m)}>
                      <X className="size-4" />
                      Recusar
                    </Button>
                  )}
                </>
              )}
            </div>
          </Cartao>
        );
      })}

      <DialogoTexto
        aberto={!!recusando}
        onFechar={() => setRecusando(null)}
        titulo={`Recusar ${recusando?.nomeCompleto ?? ""}`}
        descricao="O motorista vê o motivo no painel dele e pode corrigir os dados."
        rotuloBotao="Recusar cadastro"
        sugestoes={MOTIVOS_RECUSA}
        perigo
        onConfirmar={(motivo) => executar("motorista_recusar", recusando!.uid, { motivo })}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Assinantes e cortesia                                               */
/* ------------------------------------------------------------------ */

export function AbaAssinantes({
  lista,
  usuarios,
  executar,
}: {
  lista: AdminAssinante[];
  usuarios: AdminUsuario[];
  executar: Executar;
}) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "pagos" | "cortesia">("todos");
  const [dando, setDando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const filtrados = lista.filter(
    (a) =>
      (filtro === "todos" || (filtro === "pagos" ? !a.cortesia : a.cortesia)) &&
      combina(busca, a.nomeCompleto, a.email),
  );

  async function remover(a: AdminAssinante) {
    if (!window.confirm(`Tirar o Pro de cortesia de ${a.nomeCompleto}? A conta volta ao Gratuito.`)) return;
    setOcupado(a.uid);
    try {
      await executar("premium_remover_cortesia", a.uid);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <BarraFiltro
            busca={busca}
            onBusca={setBusca}
            placeholder="Nome ou e-mail"
            filtros={[
              { id: "todos", rotulo: "Todos", qtd: lista.length },
              { id: "pagos", rotulo: "Pagantes", qtd: lista.filter((a) => !a.cortesia).length },
              { id: "cortesia", rotulo: "Cortesia", qtd: lista.filter((a) => a.cortesia).length },
            ]}
            filtro={filtro}
            onFiltro={setFiltro}
            total={filtrados.length}
          />
        </div>
        <Button variant="premium" size="sm" className="h-10" onClick={() => setDando(true)}>
          <Gift className="size-4" />
          Dar Pro de cortesia
        </Button>
      </div>

      {filtrados.length === 0 && <Vazio>Nenhum assinante aqui.</Vazio>}
      {filtrados.map((a) => (
        <Cartao key={a.uid}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{a.nomeCompleto}</span>
              <span className="selo-premium inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
                <Crown className="size-3" />
                {nomePlano(a.plano)}
              </span>
              {a.cortesia ? (
                <Badge variant="outline">Cortesia</Badge>
              ) : a.cancelado ? (
                <Badge variant="destructive">Cancelou</Badge>
              ) : (
                <Badge variant="success">Renovação automática</Badge>
              )}
            </div>
            <p className="mt-1 truncate text-sm text-muted-foreground">{mascararEmail(a.email)}</p>
            <p className="tabular mt-1 font-mono text-xs text-muted-foreground">
              {a.cortesia
                ? `vale até ${formatDateBR(a.expiraEm)}`
                : `${formatCurrencyBRL(a.valor)} · ${a.cancelado ? "termina" : "próxima cobrança"} ${a.expiraEm ? formatDateBR(a.expiraEm) : "a definir"}${a.statusMp ? ` · Mercado Pago: ${a.statusMp}` : ""}`}
            </p>
          </div>
          {a.cortesia && (
            <div className="flex shrink-0 gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                disabled={ocupado === a.uid}
                onClick={() => remover(a)}
              >
                {ocupado === a.uid ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                Tirar cortesia
              </Button>
            </div>
          )}
        </Cartao>
      ))}

      <DialogoCortesia
        aberto={dando}
        onFechar={() => setDando(false)}
        usuarios={usuarios}
        assinantes={lista}
        executar={executar}
      />
    </div>
  );
}

function DialogoCortesia({
  aberto,
  onFechar,
  usuarios,
  assinantes,
  executar,
}: {
  aberto: boolean;
  onFechar: () => void;
  usuarios: AdminUsuario[];
  assinantes: AdminAssinante[];
  executar: Executar;
}) {
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState<AdminUsuario | null>(null);
  const [dias, setDias] = useState(30);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const pagantes = useMemo(
    () => new Set(assinantes.filter((a) => !a.cortesia && !a.cancelado).map((a) => a.uid)),
    [assinantes],
  );
  const opcoes = busca.trim()
    ? usuarios.filter((u) => !pagantes.has(u.uid) && combina(busca, u.nomeCompleto, u.email)).slice(0, 6)
    : [];

  function fechar() {
    setBusca("");
    setEscolhido(null);
    setDias(30);
    setErro(null);
    onFechar();
  }

  async function confirmar() {
    if (!escolhido) return;
    setEnviando(true);
    setErro(null);
    try {
      await executar("premium_cortesia", escolhido.uid, { dias });
      fechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao dar a cortesia.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && fechar()}>
      <DialogContent>
        <DialogTitle className="font-display text-lg font-medium">Dar Pro de cortesia</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">
          Libera tudo do Pro sem cobrança. Acaba sozinho na data e a conta volta ao Gratuito.
        </DialogDescription>

        {escolhido ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-foreground/[0.1] bg-card px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{escolhido.nomeCompleto}</p>
              <p className="truncate text-xs text-muted-foreground">{mascararEmail(escolhido.email)}</p>
            </div>
            <button type="button" onClick={() => setEscolhido(null)} className="text-xs text-muted-foreground hover:text-foreground">
              Trocar
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <input
              autoFocus
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar pelo nome ou e-mail"
              className="h-10 w-full rounded-xl border border-foreground/[0.1] bg-card px-3 text-sm outline-none focus:border-trajetto/50"
            />
            <div className="mt-2 space-y-1">
              {opcoes.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => setEscolhido(u)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-secondary"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{u.nomeCompleto}</span>
                    <span className="block truncate text-xs text-muted-foreground">{mascararEmail(u.email)}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {u.tipoConta === "motorista" ? "Motorista" : "Cliente"}
                  </span>
                </button>
              ))}
              {busca.trim() && opcoes.length === 0 && (
                <p className="px-1 py-2 text-xs text-muted-foreground">Ninguém encontrado (ou já é assinante pagante).</p>
              )}
            </div>
          </div>
        )}

        <p className="mt-4 text-sm font-medium">Por quanto tempo</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[7, 30, 90, 180, 365].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDias(d)}
              className={`h-8 rounded-full border px-3 text-xs transition-colors ${dias === d ? "border-carbon-900 bg-carbon-900 text-white" : "border-foreground/[0.1] bg-card text-muted-foreground hover:text-foreground"}`}
            >
              {d === 365 ? "1 ano" : `${d} dias`}
            </button>
          ))}
        </div>

        {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={fechar}>
            Voltar
          </Button>
          <Button variant="premium" size="sm" disabled={!escolhido || enviando} onClick={confirmar}>
            {enviando ? <Loader2 className="size-4 animate-spin" /> : <Gift className="size-4" />}
            Liberar Pro
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Denúncias                                                           */
/* ------------------------------------------------------------------ */

export function AbaDenuncias({
  lista,
  executar,
  onVerAlvo,
}: {
  lista: AdminDenuncia[];
  executar: Executar;
  onVerAlvo: (d: AdminDenuncia) => void;
}) {
  const [filtro, setFiltro] = useState<"aberta" | "resolvidas" | "todas">("aberta");
  const [busca, setBusca] = useState("");
  const [resolvendo, setResolvendo] = useState<{ d: AdminDenuncia; procede: boolean } | null>(null);

  const filtradas = lista.filter(
    (d) =>
      (filtro === "todas" || (filtro === "aberta" ? d.status === "aberta" : d.status !== "aberta")) &&
      combina(busca, d.alvoNome, d.autorNome, d.motivo, d.detalhe),
  );

  return (
    <div className="space-y-3">
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Quem, motivo ou rota"
        filtros={[
          { id: "aberta", rotulo: "Abertas", qtd: lista.filter((d) => d.status === "aberta").length },
          { id: "resolvidas", rotulo: "Resolvidas", qtd: lista.filter((d) => d.status !== "aberta").length },
          { id: "todas", rotulo: "Todas", qtd: lista.length },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtradas.length}
      />
      {filtradas.length === 0 && (
        <Vazio>{filtro === "aberta" ? "Nenhuma denúncia esperando você." : "Nenhuma denúncia aqui."}</Vazio>
      )}
      {filtradas.map((d) => (
        <Cartao key={d.id}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{d.tipo === "frete" ? "Frete" : "Pessoa"}</Badge>
              <span className="font-medium">{d.motivo}</span>
              {d.status === "procedente" && <Badge variant="destructive">Procedente</Badge>}
              {d.status === "improcedente" && <Badge variant="outline">Sem fundamento</Badge>}
            </div>
            <p className="mt-1 text-sm">
              <span className="text-muted-foreground">Denunciado: </span>
              <button type="button" onClick={() => onVerAlvo(d)} className="font-medium underline-offset-4 hover:underline">
                {d.alvoNome || "não identificado"}
              </button>
            </p>
            {d.detalhe && <p className="mt-1 text-sm text-foreground/80">“{d.detalhe}”</p>}
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              por {d.autorNome} · {formatDateBR(d.criadoEm)}
            </p>
            {d.resolucao && <p className="mt-1 text-xs text-muted-foreground">Decisão: {d.resolucao}</p>}
          </div>
          {d.status === "aberta" && (
            <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
              <Button variant="primary" size="sm" onClick={() => setResolvendo({ d, procede: true })}>
                <Check className="size-4" />
                Procede
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setResolvendo({ d, procede: false })}>
                <X className="size-4" />
                Sem fundamento
              </Button>
            </div>
          )}
        </Cartao>
      ))}

      <DialogoTexto
        aberto={!!resolvendo}
        onFechar={() => setResolvendo(null)}
        titulo={resolvendo?.procede ? "Denúncia procede" : "Denúncia sem fundamento"}
        descricao={
          resolvendo?.procede
            ? "Anote o que você fez. Para suspender a pessoa ou tirar o frete do ar, use as abas Usuários e Fretes."
            : "Anote por que a denúncia não procede (opcional)."
        }
        rotuloBotao="Encerrar denúncia"
        obrigatorio={false}
        sugestoes={
          resolvendo?.procede
            ? ["Usuário suspenso", "Frete tirado do ar", "Usuário advertido"]
            : ["Conversei com as duas partes", "Sem provas"]
        }
        onConfirmar={(motivo) =>
          executar(resolvendo!.procede ? "denuncia_procedente" : "denuncia_improcedente", resolvendo!.d.id, { motivo })
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Fretes                                                              */
/* ------------------------------------------------------------------ */

export function AbaFretes({
  lista,
  executar,
  buscaInicial = "",
}: {
  lista: AdminFrete[];
  executar: Executar;
  buscaInicial?: string;
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [filtro, setFiltro] = useState<"ativo" | "finalizado" | "cancelado" | "todos">("todos");
  const [ocupado, setOcupado] = useState<string | null>(null);

  const filtrados = lista.filter(
    (f) =>
      (filtro === "todos" || f.status === filtro) &&
      combina(busca, f.cidadeOrigem, f.cidadeDestino, f.clienteNome, f.descricaoCarga, f.id),
  );

  async function rodar(tipo: AcaoAdmin, f: AdminFrete, pergunta: string) {
    if (!window.confirm(pergunta)) return;
    setOcupado(f.id + tipo);
    try {
      await executar(tipo, f.id);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="space-y-3">
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Cidade, cliente ou carga"
        filtros={[
          { id: "todos", rotulo: "Todos", qtd: lista.length },
          { id: "ativo", rotulo: "Ativos", qtd: lista.filter((f) => f.status === "ativo").length },
          { id: "finalizado", rotulo: "Finalizados", qtd: lista.filter((f) => f.status === "finalizado").length },
          { id: "cancelado", rotulo: "Cancelados", qtd: lista.filter((f) => f.status === "cancelado").length },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtrados.length}
      />
      {filtrados.length === 0 && <Vazio>Nenhum frete aqui.</Vazio>}
      {filtrados.map((f) => (
        <Cartao key={f.id}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">
                {f.cidadeOrigem}/{f.estadoOrigem} → {f.cidadeDestino}/{f.estadoDestino}
              </span>
              {f.status === "ativo" ? (
                <Badge variant="lime">Ativo</Badge>
              ) : f.status === "finalizado" ? (
                <Badge variant="outline">Finalizado</Badge>
              ) : (
                <Badge variant="destructive">Cancelado</Badge>
              )}
            </div>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {f.descricaoCarga} · {formatCurrencyBRL(f.valorFrete)} · {f.clienteNome}
            </p>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground/70">{formatDateBR(f.criadoEm)}</p>
          </div>
          <div className="shrink-0">
            {f.status === "cancelado" ? (
              <Button variant="outline" size="sm" disabled={ocupado === f.id + "frete_reativar"} onClick={() => rodar("frete_reativar", f, "Reativar este frete?")}>
                {ocupado === f.id + "frete_reativar" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                Reativar
              </Button>
            ) : f.status === "ativo" ? (
              <Button variant="ghost" size="sm" className="text-destructive" disabled={ocupado === f.id + "frete_cancelar"} onClick={() => rodar("frete_cancelar", f, "Tirar este frete do ar?")}>
                {ocupado === f.id + "frete_cancelar" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                Tirar do ar
              </Button>
            ) : null}
          </div>
        </Cartao>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Usuários                                                            */
/* ------------------------------------------------------------------ */

export function AbaUsuarios({
  lista,
  executar,
  buscaInicial = "",
}: {
  lista: AdminUsuario[];
  executar: Executar;
  buscaInicial?: string;
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [filtro, setFiltro] = useState<"todos" | "motorista" | "cliente" | "premium" | "suspensos">("todos");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const { abertos, alternar } = useRevelar(executar);

  const filtrados = lista.filter(
    (u) =>
      (filtro === "todos" ||
        (filtro === "motorista" && u.tipoConta === "motorista") ||
        (filtro === "cliente" && u.tipoConta === "cliente") ||
        (filtro === "premium" && u.plano !== "gratuito") ||
        (filtro === "suspensos" && u.suspenso)) &&
      combina(busca, u.nomeCompleto, u.email, u.documento, u.cidade, u.telefone),
  );

  async function rodar(tipo: AcaoAdmin, u: AdminUsuario, pergunta: string) {
    if (!window.confirm(pergunta)) return;
    setOcupado(u.uid + tipo);
    try {
      await executar(tipo, u.uid);
    } finally {
      setOcupado(null);
    }
  }

  // Cadastros dos últimos 30 dias por origem (?origem= do link da bio).
  const desde = Date.now() - 30 * 86400000;
  const porOrigem = Object.entries(
    lista
      .filter((u) => u.criadoEm >= desde)
      .reduce<Record<string, number>>((acc, u) => {
        const o = u.origem || "antes da contagem";
        acc[o] = (acc[o] ?? 0) + 1;
        return acc;
      }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-3">
      {porOrigem.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-medium">De onde vieram os cadastros (30 dias)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {porOrigem.map(([o, n]) => (
              <span key={o} className="rounded-lg bg-secondary px-2.5 py-1 text-sm">
                <span className="capitalize">{o}</span> <b className="font-mono tabular-nums">{n}</b>
              </span>
            ))}
          </div>
        </div>
      )}
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Nome, e-mail, CPF ou cidade"
        filtros={[
          { id: "todos", rotulo: "Todos", qtd: lista.length },
          { id: "motorista", rotulo: "Motoristas", qtd: lista.filter((u) => u.tipoConta === "motorista").length },
          { id: "cliente", rotulo: "Clientes", qtd: lista.filter((u) => u.tipoConta === "cliente").length },
          { id: "premium", rotulo: "Pro", qtd: lista.filter((u) => u.plano !== "gratuito").length },
          { id: "suspensos", rotulo: "Suspensos", qtd: lista.filter((u) => u.suspenso).length },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtrados.length}
      />
      {filtrados.length === 0 && <Vazio>Nenhum usuário aqui.</Vazio>}
      {filtrados.map((u) => {
        const ver = abertos.has(u.uid);
        return (
          <Cartao key={u.uid}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{u.nomeCompleto}</span>
                <Badge variant="outline">{u.tipoConta === "motorista" ? "Motorista" : "Cliente"}</Badge>
                {u.plano !== "gratuito" && (
                  <span className="selo-premium inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
                    <Crown className="size-3" />
                    {nomePlano(u.plano)}
                  </span>
                )}
                {u.admin && <Badge variant="lime">Admin</Badge>}
                {u.suspenso && <Badge variant="destructive">Suspenso</Badge>}
              </div>
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {ver ? u.email : mascararEmail(u.email)} · {u.cidade}/{u.estado}
              </p>
              {ver && (
                <p className="tabular mt-0.5 text-sm text-muted-foreground">
                  {formatarDocumento(u.documento)} · {formatarTelefone(u.telefone)}
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-mono text-xs text-muted-foreground/70">desde {formatDateBR(u.criadoEm)}</span>
                <BotaoRevelar aberto={ver} onClick={() => alternar(u.uid)} />
              </div>
            </div>
            <div className="shrink-0">
              {u.admin ? null : u.suspenso ? (
                <Button variant="outline" size="sm" disabled={ocupado === u.uid + "user_reativar"} onClick={() => rodar("user_reativar", u, `Reativar ${u.nomeCompleto}?`)}>
                  {ocupado === u.uid + "user_reativar" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                  Reativar
                </Button>
              ) : (
                <Button variant="ghost" size="sm" className="text-destructive" disabled={ocupado === u.uid + "user_suspender"} onClick={() => rodar("user_suspender", u, `Suspender ${u.nomeCompleto}? Não poderá publicar fretes nem conversar.`)}>
                  {ocupado === u.uid + "user_suspender" ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />}
                  Suspender
                </Button>
              )}
            </div>
          </Cartao>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Histórico                                                           */
/* ------------------------------------------------------------------ */

const DESCRICAO_ACAO: Record<string, string> = {
  frete_cancelar: "tirou do ar o frete",
  frete_reativar: "reativou o frete",
  user_suspender: "suspendeu",
  user_reativar: "reativou",
  motorista_verificar: "verificou o motorista",
  motorista_desverificar: "tirou o selo de",
  motorista_recusar: "recusou o cadastro de",
  premium_cortesia: "deu Pro de cortesia para",
  selo_aprovar: "aprovou o Selo Profissional de",
  selo_recusar: "recusou o Selo Profissional de",
  selo_remover: "tirou o Selo Profissional de",
  premium_remover_cortesia: "tirou a cortesia de",
  denuncia_procedente: "deu como procedente a denúncia contra",
  denuncia_improcedente: "encerrou sem fundamento a denúncia contra",
  dados_ver: "abriu os dados pessoais de",
};

export function AbaHistorico({ lista }: { lista: AdminLog[] }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "moderacao" | "dados">("todos");
  const filtrados = lista.filter(
    (l) =>
      (filtro === "todos" || (filtro === "dados" ? l.acao === "dados_ver" : l.acao !== "dados_ver")) &&
      combina(busca, l.alvoNome, l.adminNome, l.detalhe, DESCRICAO_ACAO[l.acao] ?? l.acao),
  );

  return (
    <div className="space-y-3">
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Quem fez ou com quem"
        filtros={[
          { id: "todos", rotulo: "Tudo" },
          { id: "moderacao", rotulo: "Moderação" },
          { id: "dados", rotulo: "Acesso a dados" },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtrados.length}
      />
      {filtrados.length === 0 ? (
        <Vazio>Nenhuma ação registrada ainda.</Vazio>
      ) : (
        <ol className="overflow-hidden rounded-2xl border border-foreground/[0.08] bg-card">
          {filtrados.map((l) => (
            <li key={l.id} className="flex flex-col gap-0.5 border-b border-foreground/[0.06] px-4 py-3 last:border-0 sm:flex-row sm:items-baseline sm:gap-4">
              <span className="tabular w-36 shrink-0 font-mono text-xs text-muted-foreground">
                {l.em ? new Date(l.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : ""}
              </span>
              <span className="min-w-0 text-sm">
                <span className="font-medium">{l.adminNome}</span>{" "}
                <span className="text-muted-foreground">{DESCRICAO_ACAO[l.acao] ?? l.acao}</span>{" "}
                <span className="font-medium">{l.alvoNome}</span>
                {l.detalhe && <span className="text-muted-foreground"> · {l.detalhe}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Pedidos do Selo Profissional: confere o RNTRC (motorista) ou o CNPJ (empresa). */
export function AbaSelos({ lista, executar }: { lista: AdminSelo[]; executar: Executar }) {
  const [filtro, setFiltro] = useState<"pendente" | "aprovado" | "todas">("pendente");
  const [busca, setBusca] = useState("");
  const [recusando, setRecusando] = useState<{ s: AdminSelo; remover: boolean } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const filtradas = lista.filter(
    (s) => (filtro === "todas" || s.status === filtro) && combina(busca, s.nome, s.rntrc ?? "", s.cnpj ?? ""),
  );

  async function aprovar(s: AdminSelo) {
    setOcupado(s.uid);
    try {
      await executar("selo_aprovar", s.uid);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="space-y-3">
      <BarraFiltro
        busca={busca}
        onBusca={setBusca}
        placeholder="Nome, RNTRC ou CNPJ"
        filtros={[
          { id: "pendente", rotulo: "Esperando", qtd: lista.filter((s) => s.status === "pendente").length },
          { id: "aprovado", rotulo: "Aprovados", qtd: lista.filter((s) => s.status === "aprovado").length },
          { id: "todas", rotulo: "Todos", qtd: lista.length },
        ]}
        filtro={filtro}
        onFiltro={setFiltro}
        total={filtradas.length}
      />
      {filtradas.length === 0 && (
        <Vazio>{filtro === "pendente" ? "Nenhum pedido de selo esperando você." : "Nenhum pedido aqui."}</Vazio>
      )}
      {filtradas.map((s) => (
        <Cartao key={s.uid}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{s.nome}</span>
              <Badge variant="outline">{s.tipoConta === "motorista" ? "Motorista" : "Empresa"}</Badge>
              {s.status === "aprovado" && <Badge variant="lime">Aprovado</Badge>}
              {s.status === "recusado" && <Badge variant="destructive">Recusado</Badge>}
            </div>
            <p className="mt-1 font-mono text-sm">
              {s.rntrc ? `RNTRC ${s.rntrc}` : s.cnpj ? `CNPJ ${formatarDocumento(s.cnpj)}` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Pedido em {formatDateBR(s.pedidoEm)}
              {s.motivo ? ` · ${s.motivo}` : ""}
            </p>
            <p className="mt-2 text-xs">
              <a
                href={
                  s.rntrc
                    ? "https://consultapublica.antt.gov.br/Site/ConsultaRNTRC.aspx"
                    : "https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.aspx"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-trajetto underline-offset-4 hover:underline"
              >
                {s.rntrc ? "Conferir na consulta pública da ANTT" : "Conferir o CNPJ na Receita Federal"}
              </a>
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
            {s.status !== "aprovado" && (
              <Button variant="primary" size="sm" disabled={ocupado === s.uid} onClick={() => aprovar(s)}>
                {ocupado === s.uid ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-4" />}
                Aprovar selo
              </Button>
            )}
            {s.status === "pendente" && (
              <Button variant="ghost" size="sm" onClick={() => setRecusando({ s, remover: false })}>
                <X className="size-4" />
                Recusar
              </Button>
            )}
            {s.status === "aprovado" && (
              <Button variant="ghost" size="sm" onClick={() => setRecusando({ s, remover: true })}>
                <XCircle className="size-4" />
                Tirar selo
              </Button>
            )}
          </div>
        </Cartao>
      ))}

      <DialogoTexto
        aberto={!!recusando}
        onFechar={() => setRecusando(null)}
        titulo={recusando?.remover ? "Tirar o Selo Profissional" : "Recusar o Selo Profissional"}
        descricao="A pessoa recebe o motivo no aviso."
        rotuloBotao={recusando?.remover ? "Tirar selo" : "Recusar"}
        perigo
        sugestoes={
          recusando?.s.tipoConta === "motorista"
            ? ["RNTRC não encontrado na ANTT", "RNTRC em nome de outra pessoa", "RNTRC vencido"]
            : ["CNPJ inativo na Receita", "CNPJ em nome de outra empresa"]
        }
        onConfirmar={(motivo) =>
          executar(recusando!.remover ? "selo_remover" : "selo_recusar", recusando!.s.uid, { motivo })
        }
      />
    </div>
  );
}
