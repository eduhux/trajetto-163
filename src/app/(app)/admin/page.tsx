"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, ShieldAlert, Package, User, Ban, RotateCcw, XCircle, Truck, BadgeCheck } from "lucide-react";
import { SeloVerificado } from "@/components/shared/selo-verificado";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TelaCarregando } from "@/components/shared/loading";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { formatCurrencyBRL, formatDateBR } from "@/lib/utils";
import {
  buscarDadosAdmin,
  acaoAdmin,
  type AcaoAdmin,
  type AdminFrete,
  type AdminMotorista,
  type AdminUsuario,
} from "@/features/admin/services/admin-service";

export default function AdminPage() {
  const { perfil } = useAuth();
  const [aba, setAba] = useState<"motoristas" | "fretes" | "usuarios">("motoristas");
  const [motoristas, setMotoristas] = useState<AdminMotorista[]>([]);
  const [fretes, setFretes] = useState<AdminFrete[]>([]);
  const [usuarios, setUsuarios] = useState<AdminUsuario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [processando, setProcessando] = useState<string | null>(null);

  useEffect(() => {
    if (!perfil?.admin) return;
    buscarDadosAdmin()
      .then((d) => {
        setFretes(d.fretes);
        setUsuarios(d.usuarios);
        setMotoristas(d.motoristas ?? []);
      })
      .catch(() => setErro("Não foi possível carregar os dados."))
      .finally(() => setCarregando(false));
  }, [perfil]);

  if (!perfil) return null;

  if (!perfil.admin) {
    return (
      <main className="container max-w-lg py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-rodovia-400" />
        <h1 className="mt-4 font-display text-2xl font-medium">Acesso restrito</h1>
        <p className="mt-2 text-muted-foreground">Esta área é só para administradores.</p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/painel">Voltar ao painel</Link>
        </Button>
      </main>
    );
  }

  async function executar(tipo: AcaoAdmin, id: string, confirma: string) {
    if (!window.confirm(confirma)) return;
    setProcessando(id + tipo);
    try {
      await acaoAdmin(tipo, id);
      if (tipo.startsWith("motorista_")) {
        setMotoristas((lista) =>
          lista.map((m) =>
            m.uid === id ? { ...m, verificado: tipo === "motorista_verificar" } : m,
          ),
        );
      } else if (tipo.startsWith("frete_")) {
        setFretes((lista) =>
          lista.map((f) =>
            f.id === id
              ? { ...f, status: tipo === "frete_cancelar" ? "cancelado" : "ativo" }
              : f,
          ),
        );
      } else {
        setUsuarios((lista) =>
          lista.map((u) =>
            u.uid === id ? { ...u, suspenso: tipo === "user_suspender" } : u,
          ),
        );
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Falha na ação.");
    } finally {
      setProcessando(null);
    }
  }

  return (
    <main className="container max-w-4xl py-10">
      <div className="flex items-center gap-2">
        <Badge variant="lime" className="font-mono">
          <ShieldAlert className="size-3" /> Admin
        </Badge>
      </div>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Moderação</h1>
      <p className="mt-1 text-muted-foreground">
        Confira motoristas e gerencie fretes e usuários da plataforma.
      </p>

      {/* Abas */}
      <div className="mt-6 flex gap-1 rounded-xl bg-background/40 p-1 ring-1 ring-inset ring-border">
        <button
          onClick={() => setAba("motoristas")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${aba === "motoristas" ? "bg-trajetto/15 text-trajetto" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Truck className="size-4" /> Motoristas
          {motoristas.some((m) => !m.verificado) && (
            <span className="tabular rounded-full bg-rodovia/20 px-1.5 text-xs text-rodovia-500">
              {motoristas.filter((m) => !m.verificado).length}
            </span>
          )}
        </button>
        <button
          onClick={() => setAba("fretes")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${aba === "fretes" ? "bg-trajetto/15 text-trajetto" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Package className="size-4" /> Fretes
        </button>
        <button
          onClick={() => setAba("usuarios")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${aba === "usuarios" ? "bg-trajetto/15 text-trajetto" : "text-muted-foreground hover:text-foreground"}`}
        >
          <User className="size-4" /> Usuários
        </button>
      </div>

      {carregando ? (
        <TelaCarregando texto="Carregando..." />
      ) : erro ? (
        <p className="mt-10 text-center text-sm text-destructive">{erro}</p>
      ) : aba === "motoristas" ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-muted-foreground">
            Confira CNH, placa e telefone antes de verificar (por exemplo, pedindo foto da CNH e do
            documento do veículo pelo WhatsApp). O selo aparece para os clientes no chat.
          </p>
          {motoristas.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">Nenhum motorista cadastrado.</p>
          )}
          {motoristas.map((m) => (
            <div key={m.uid} className="surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{m.nomeCompleto}</span>
                  {m.verificado ? (
                    <SeloVerificado />
                  ) : (
                    <Badge variant="outline" className="border-rodovia/50 text-rodovia-500">Pendente</Badge>
                  )}
                </div>
                <dl className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-0.5 text-sm text-muted-foreground sm:grid-cols-2">
                  <div><dt className="inline">CPF/CNPJ: </dt><dd className="tabular inline text-foreground/85">{m.documento || "não informado"}</dd></div>
                  <div><dt className="inline">Telefone: </dt><dd className="tabular inline text-foreground/85">{m.telefone || "não informado"}</dd></div>
                  <div><dt className="inline">CNH: </dt><dd className="tabular inline text-foreground/85">{m.cnhNumero || "não informada"} · cat. {m.cnhCategoria || "?"}</dd></div>
                  <div><dt className="inline">Placa: </dt><dd className="tabular inline uppercase text-foreground/85">{m.placa || "não informada"}</dd></div>
                  <div><dt className="inline">Veículo: </dt><dd className="inline text-foreground/85">{m.tipoVeiculo || "?"} · {m.capacidadeCargaKg.toLocaleString("pt-BR")} kg</dd></div>
                  <div><dt className="inline">Cidade: </dt><dd className="inline text-foreground/85">{m.cidade}/{m.estado}</dd></div>
                </dl>
                <p className="mt-1 truncate text-xs text-muted-foreground/70">{m.email}</p>
              </div>
              <div className="shrink-0">
                {m.verificado ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    disabled={processando === m.uid + "motorista_desverificar"}
                    onClick={() => executar("motorista_desverificar", m.uid, `Tirar o selo de verificado de ${m.nomeCompleto}?`)}
                  >
                    {processando === m.uid + "motorista_desverificar" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                    Tirar selo
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={processando === m.uid + "motorista_verificar"}
                    onClick={() => executar("motorista_verificar", m.uid, `Confirmar que você conferiu os dados de ${m.nomeCompleto} e dar o selo de verificado?`)}
                  >
                    {processando === m.uid + "motorista_verificar" ? <Loader2 className="size-4 animate-spin" /> : <BadgeCheck className="size-4" />}
                    Verificar
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : aba === "fretes" ? (
        <div className="mt-6 space-y-3">
          {fretes.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">Nenhum frete.</p>
          )}
          {fretes.map((f) => (
            <div key={f.id} className="surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">
                    {f.cidadeOrigem}/{f.estadoOrigem} → {f.cidadeDestino}/{f.estadoDestino}
                  </span>
                  <StatusBadge status={f.status} />
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {f.descricaoCarga} · {formatCurrencyBRL(f.valorFrete)} · {f.clienteNome}
                </p>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground/60">
                  {formatDateBR(f.criadoEm)}
                </p>
              </div>
              <div className="shrink-0">
                {f.status === "cancelado" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={processando === f.id + "frete_reativar"}
                    onClick={() => executar("frete_reativar", f.id, "Reativar este frete?")}
                  >
                    {processando === f.id + "frete_reativar" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                    Reativar
                  </Button>
                ) : f.status === "ativo" ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    disabled={processando === f.id + "frete_cancelar"}
                    onClick={() => executar("frete_cancelar", f.id, "Cancelar (tirar do ar) este frete?")}
                  >
                    {processando === f.id + "frete_cancelar" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                    Cancelar
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">finalizado</span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {usuarios.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">Nenhum usuário.</p>
          )}
          {usuarios.map((u) => (
            <div key={u.uid} className="surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{u.nomeCompleto}</span>
                  <Badge variant="outline" className="">{u.tipoConta === "motorista" ? "Motorista" : "Cliente"}</Badge>
                  <Badge variant="outline" className="">{u.plano}</Badge>
                  {u.admin && <Badge variant="lime" className="">Admin</Badge>}
                  {u.suspenso && <Badge variant="outline" className="border-destructive/40 text-destructive">Suspenso</Badge>}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {u.email} · {u.cidade}/{u.estado}
                </p>
              </div>
              <div className="shrink-0">
                {u.admin ? (
                  <span className="text-xs text-muted-foreground">—</span>
                ) : u.suspenso ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={processando === u.uid + "user_reativar"}
                    onClick={() => executar("user_reativar", u.uid, `Reativar ${u.nomeCompleto}?`)}
                  >
                    {processando === u.uid + "user_reativar" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                    Reativar
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    disabled={processando === u.uid + "user_suspender"}
                    onClick={() => executar("user_suspender", u.uid, `Suspender ${u.nomeCompleto}? Ele não poderá publicar fretes.`)}
                  >
                    {processando === u.uid + "user_suspender" ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />}
                    Suspender
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

function StatusBadge({ status }: { status: AdminFrete["status"] }) {
  if (status === "ativo") return <Badge variant="lime" className="">Ativo</Badge>;
  if (status === "finalizado")
    return <Badge variant="outline" className="">Finalizado</Badge>;
  return (
    <Badge variant="outline" className="border-destructive/40 text-destructive">
      Cancelado
    </Badge>
  );
}
