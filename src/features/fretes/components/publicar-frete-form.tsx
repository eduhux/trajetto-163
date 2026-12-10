"use client";

import { AVISO_EMAIL_NAO_CONFIRMADO } from "@/features/auth/services/verificacao-email";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Timestamp } from "firebase/firestore";
import { AlertCircle, Loader2, Scale, Zap } from "lucide-react";
import { pisoDoFrete } from "@/lib/rotas/estimativa";
import { VEICULOS_DISPONIVEL } from "@/config/disponibilidade";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { PrecoReferencia } from "@/features/fretes/components/preco-referencia";
import { CidadeCombobox } from "@/features/fretes/components/cidade-combobox";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useUIStore } from "@/stores";
import { publicarFreteSchema, type PublicarFreteInput } from "@/lib/validations";
import { publicarFrete, atualizarFrete } from "@/features/fretes/services/frete-service";
import { iniciarImpulso } from "@/features/fretes/components/botao-impulsionar";
import { IMPULSO, isPremium } from "@/config/planos";
import { formatCurrencyBRL } from "@/lib/utils";
import type { EstadoUF, FreteDoc } from "@/types";
import { ESTADOS } from "@/types";

function paraInputDate(v: FreteDoc["dataColeta"]): string {
  const ms = v instanceof Timestamp ? v.toMillis() : typeof v === "number" ? v : 0;
  if (!ms) return "";
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function PublicarFreteForm({ frete, modelo }: { frete?: FreteDoc; modelo?: FreteDoc }) {
  const router = useRouter();
  const { perfil } = useAuth();
  const [impulsionar, setImpulsionar] = useState(false);
  const abrirModal = useUIStore((s) => s.abrirModal);
  const [erro, setErro] = useState<string | null>(null);
  // Valor abaixo do piso: pede confirmação antes de publicar.
  const [publicando, setPublicando] = useState(false);
  const [abaixoPiso, setAbaixoPiso] = useState<{ piso: number; eixos: number; dados: PublicarFreteInput } | null>(null);

  const ehEdicao = !!frete;

  // "Repetir frete": copia tudo do anterior, menos a data de coleta.
  const base = frete ?? modelo;
  const valoresIniciais = (
    base
      ? {
          estadoOrigem: base.estadoOrigem,
          estadoDestino: base.estadoDestino,
          cidadeOrigem: base.cidadeOrigem,
          cidadeDestino: base.cidadeDestino,
          descricaoCarga: base.descricaoCarga,
          pesoKg: String(base.pesoKg),
          volumeM3: base.volumeM3 != null ? String(base.volumeM3) : "",
          valorACombinar: base.valorACombinar ?? false,
          valorFrete: base.valorACombinar ? "" : String(base.valorFrete),
          dataColeta: frete ? paraInputDate(frete.dataColeta) : "",
          observacoes: base.observacoes ?? "",
          urgencia: base.urgencia,
          veiculos: base.veiculos ?? [],
        }
      : { urgencia: "normal", valorACombinar: false, veiculos: [] }
  ) as unknown as DefaultValues<PublicarFreteInput>;

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PublicarFreteInput>({
    resolver: zodResolver(publicarFreteSchema),
    defaultValues: valoresIniciais,
  });

  const valorACombinar = watch("valorACombinar");
  const estadoOrigem = watch("estadoOrigem") as EstadoUF | "" | undefined;
  const estadoDestino = watch("estadoDestino") as EstadoUF | "" | undefined;

  // Ao trocar o estado, limpa a cidade (sem apagar o valor pré-preenchido na 1ª carga).
  const montouOrigem = useRef(false);
  const montouDestino = useRef(false);
  useEffect(() => {
    if (!montouOrigem.current) { montouOrigem.current = true; return; }
    setValue("cidadeOrigem", "");
  }, [estadoOrigem, setValue]);
  useEffect(() => {
    if (!montouDestino.current) { montouDestino.current = true; return; }
    setValue("cidadeDestino", "");
  }, [estadoDestino, setValue]);

  async function onSubmit(data: PublicarFreteInput, confirmouPiso = false) {
    if (!perfil) return;
    setErro(null);

    if (!confirmouPiso && !data.valorACombinar && data.valorFrete) {
      const ref = pisoDoFrete(data);
      if (ref && data.valorFrete < ref.piso) {
        setAbaixoPiso({ piso: ref.piso, eixos: ref.eixos, dados: data });
        return;
      }
    }

    if (frete) {
      try {
        await atualizarFrete(frete.id, data);
        router.push("/meus-fretes");
      } catch {
        setErro("Não foi possível salvar as alterações. Tente novamente.");
      }
      return;
    }

    const res = await publicarFrete(perfil, data);
    if (res.ok) {
      if (impulsionar && res.id) {
        try {
          window.location.href = await iniciarImpulso(res.id);
          return;
        } catch {
          // O frete já foi publicado: segue para a lista, onde o impulso pode ser pago depois.
        }
      }
      router.push(res.id ? `/meus-fretes?publicado=${res.id}` : "/meus-fretes");
      return;
    }
    if (res.motivo === "limite") {
      abrirModal("upgrade");
    } else if (res.motivo === "email") {
      setErro(AVISO_EMAIL_NAO_CONFIRMADO);
    } else {
      setErro("Não foi possível publicar o frete. Tente novamente.");
    }
  }

  return (
    <form onSubmit={handleSubmit((d) => onSubmit(d))} className="space-y-5" noValidate>
      {erro && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-4 rounded-xl bg-secondary p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="size-2.5 rounded-full border-2 border-foreground/50" /> Origem
          </p>
          <Field label="Estado" htmlFor="estadoOrigem" error={errors.estadoOrigem?.message}>
            <Select id="estadoOrigem" defaultValue="" aria-invalid={!!errors.estadoOrigem} {...register("estadoOrigem")}>
              <option value="" disabled>UF</option>
              {ESTADOS.map((uf) => (
                <option key={uf} value={uf}>{uf}</option>
              ))}
            </Select>
          </Field>
          <Field label="Cidade de origem" htmlFor="cidadeOrigem" error={errors.cidadeOrigem?.message}>
            <Controller
              control={control}
              name="cidadeOrigem"
              render={({ field }) => (
                <CidadeCombobox
                  id="cidadeOrigem"
                  estado={estadoOrigem}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  invalido={!!errors.cidadeOrigem}
                />
              )}
            />
          </Field>
        </div>

        <div className="space-y-4 rounded-xl bg-secondary p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="size-2.5 rounded-full bg-trajetto" /> Destino
          </p>
          <Field label="Estado" htmlFor="estadoDestino" error={errors.estadoDestino?.message}>
            <Select id="estadoDestino" defaultValue="" aria-invalid={!!errors.estadoDestino} {...register("estadoDestino")}>
              <option value="" disabled>UF</option>
              {ESTADOS.map((uf) => (
                <option key={uf} value={uf}>{uf}</option>
              ))}
            </Select>
          </Field>
          <Field label="Cidade de destino" htmlFor="cidadeDestino" error={errors.cidadeDestino?.message}>
            <Controller
              control={control}
              name="cidadeDestino"
              render={({ field }) => (
                <CidadeCombobox
                  id="cidadeDestino"
                  estado={estadoDestino}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  invalido={!!errors.cidadeDestino}
                />
              )}
            />
          </Field>
        </div>
      </div>

      <Controller
        control={control}
        name="veiculos"
        render={({ field }) => {
          const marcados: string[] = field.value ?? [];
          const alternar = (id: string) =>
            field.onChange(
              marcados.includes(id) ? marcados.filter((x) => x !== id) : marcados.length < 2 ? [...marcados, id] : marcados,
            );
          return (
            <div>
              <p className="text-sm font-medium">Tipo de caminhão para a carga</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Escolha até 2. Se não marcar nenhum, aparece para qualquer caminhão.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {VEICULOS_DISPONIVEL.map((v) => {
                  const ativo = marcados.includes(v.id);
                  const bloqueado = !ativo && marcados.length >= 2;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={ativo}
                      disabled={bloqueado}
                      onClick={() => alternar(v.id)}
                      className={`h-9 rounded-full border px-3.5 text-sm transition-colors ${
                        ativo
                          ? "border-trajetto bg-trajetto text-white"
                          : bloqueado
                            ? "border-input bg-card text-muted-foreground/50"
                            : "border-input bg-card text-foreground hover:border-trajetto/50"
                      }`}
                    >
                      {v.rotulo}
                    </button>
                  );
                })}
              </div>
              {errors.veiculos?.message && <p className="mt-1.5 text-xs text-destructive">{errors.veiculos.message}</p>}
            </div>
          );
        }}
      />

      <Field label="Descrição da carga" htmlFor="descricaoCarga" error={errors.descricaoCarga?.message}>
        <Textarea id="descricaoCarga" placeholder="O que será transportado?" aria-invalid={!!errors.descricaoCarga} {...register("descricaoCarga")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Peso (kg)" htmlFor="pesoKg" error={errors.pesoKg?.message}>
          <Input id="pesoKg" inputMode="numeric" aria-invalid={!!errors.pesoKg} {...register("pesoKg")} />
        </Field>
        <Field label="Volume (m³)" htmlFor="volumeM3" hint="opcional" error={errors.volumeM3?.message}>
          <Input id="volumeM3" inputMode="numeric" {...register("volumeM3")} />
        </Field>
        <Field label="Valor do frete (R$)" htmlFor="valorFrete" error={errors.valorFrete?.message}>
          <Input
            id="valorFrete"
            inputMode="numeric"
            disabled={valorACombinar}
            placeholder={valorACombinar ? "A combinar" : "Ex.: 12000"}
            aria-invalid={!!errors.valorFrete}
            {...register("valorFrete")}
          />
        </Field>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-secondary p-3.5 text-sm">
        <input
          type="checkbox"
          className="size-4 shrink-0 cursor-pointer accent-trajetto"
          {...register("valorACombinar")}
        />
        <span>
          <span className="font-medium text-foreground">Valor a combinar pelo chat</span>
          <span className="block text-xs text-muted-foreground">
            Marque se prefere negociar o valor direto com o motorista, sem definir agora.
          </span>
        </span>
      </label>

      {!valorACombinar && (
        <PrecoReferencia
          ufOrigem={estadoOrigem || undefined}
          cidadeOrigem={watch("cidadeOrigem")}
          ufDestino={estadoDestino || undefined}
          cidadeDestino={watch("cidadeDestino")}
          valorDigitado={String(watch("valorFrete") ?? "")}
          pesoKg={Number(watch("pesoKg")) || undefined}
          veiculos={watch("veiculos") ?? []}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Data da coleta" htmlFor="dataColeta" error={errors.dataColeta?.message}>
          <Input id="dataColeta" type="date" aria-invalid={!!errors.dataColeta} {...register("dataColeta")} />
        </Field>
        <Field label="Urgência" htmlFor="urgencia" error={errors.urgencia?.message}>
          <Select id="urgencia" {...register("urgencia")}>
            <option value="normal">Normal</option>
            <option value="urgente">Urgente</option>
            <option value="imediato">Imediato</option>
          </Select>
        </Field>
      </div>

      <Field label="Observações" htmlFor="observacoes" hint="opcional" error={errors.observacoes?.message}>
        <Textarea id="observacoes" placeholder="Algum detalhe importante para o motorista?" {...register("observacoes")} />
      </Field>

      {!ehEdicao && !isPremium(perfil?.plano) && (
        <label
          htmlFor="impulsionar"
          className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors ${
            impulsionar ? "border-[#e8a317] bg-[#e8a317]/10" : "border-[#e8a317]/40 bg-[#e8a317]/5 hover:border-[#e8a317]/70"
          }`}
        >
          <input
            id="impulsionar"
            type="checkbox"
            checked={impulsionar}
            onChange={(e) => setImpulsionar(e.target.checked)}
            className="mt-1 size-5 shrink-0 accent-[#e8a317]"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 font-medium">
              <Zap className="size-4 text-[#c98a0c]" /> Impulsionar este frete
              <span className="text-[#a06c00]">{formatCurrencyBRL(IMPULSO.preco)}</span>
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Fica {IMPULSO.dias} dias no topo da busca com borda de destaque, e os motoristas com alerta nessa rota
              recebem o aviso de frete urgente na hora. Pagamento único no cartão ou boleto, sem assinatura.
            </span>
          </span>
        </label>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || publicando}>
        {(isSubmitting || publicando) && <Loader2 className="animate-spin" />}
        {ehEdicao
          ? "Salvar alterações"
          : impulsionar
            ? `Publicar e impulsionar (${formatCurrencyBRL(IMPULSO.preco)})`
            : "Publicar frete"}
      </Button>
      {!ehEdicao && (
        <p className="text-center text-xs text-muted-foreground">
          Motoristas com conta no Trajjeto podem te chamar no WhatsApp do seu cadastro
          {perfil?.telefone ? ` (${perfil.telefone})` : ""} ou pelo chat do site.
        </p>
      )}
          <Dialog open={!!abaixoPiso} onOpenChange={(v) => !v && setAbaixoPiso(null)}>
        <DialogContent>
          <div>
            <DialogTitle className="flex items-center gap-2">
              <Scale className="size-5 text-[#c98a0c]" /> Valor abaixo do piso da ANTT
            </DialogTitle>
            <DialogDescription>
              Para essa rota, o piso mínimo de um caminhão de {abaixoPiso?.eixos} eixos é{" "}
              <strong className="text-foreground">{formatCurrencyBRL(abaixoPiso?.piso ?? 0)}</strong>. Pagar abaixo do
              piso pode gerar multa para quem contrata, e os motoristas costumam recusar.
            </DialogDescription>
          </div>
          <div className="mt-2 flex flex-col gap-2">
            <Button
              type="button"
              onClick={() => {
                if (!abaixoPiso) return;
                const piso = Math.ceil(abaixoPiso.piso);
                setValue("valorFrete", piso as never);
                const dados = { ...abaixoPiso.dados, valorFrete: piso };
                setAbaixoPiso(null);
                setPublicando(true);
                void onSubmit(dados, true).finally(() => setPublicando(false));
              }}
            >
              Usar o piso ({formatCurrencyBRL(Math.ceil(abaixoPiso?.piso ?? 0))}) e publicar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!abaixoPiso) return;
                const dados = abaixoPiso.dados;
                setAbaixoPiso(null);
                setPublicando(true);
                void onSubmit(dados, true).finally(() => setPublicando(false));
              }}
            >
              Publicar com o meu valor
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAbaixoPiso(null)}>
              Voltar e ajustar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
}
