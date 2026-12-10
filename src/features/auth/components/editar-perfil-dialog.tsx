"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { useAuthStore } from "@/stores";
import { atualizarDadosPerfil } from "@/features/auth/services/foto-perfil-service";
import { atualizarDadosMotorista } from "@/features/auth/services/foto-perfil-service";
import type { EstadoUF, MotoristaDoc, UserDoc } from "@/types";
import { ESTADOS } from "@/types";

const CATEGORIAS = ["A", "B", "C", "D", "E", "AB", "AC", "AD", "AE"];

const schema = z.object({
  nomeCompleto: z.string().min(2, "Informe seu nome."),
  telefone: z.string().min(8, "Informe um telefone válido."),
  cidade: z.string().min(2, "Informe sua cidade."),
  estado: z.enum(ESTADOS as [EstadoUF, ...EstadoUF[]]),
  // Só para motorista ainda sem selo (depois do selo, CNH e placa ficam travadas).
  cnhNumero: z.string().optional(),
  cnhCategoria: z.string().optional(),
  placa: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function EditarPerfilDialog({
  perfil,
  motorista = null,
  open,
  onOpenChange,
}: {
  perfil: UserDoc;
  motorista?: MotoristaDoc | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      nomeCompleto: perfil.nomeCompleto,
      telefone: perfil.telefone,
      cidade: perfil.cidade,
      estado: perfil.estado,
      cnhNumero: motorista?.cnhNumero ?? "",
      cnhCategoria: motorista?.cnhCategoria ?? "",
      placa: motorista?.placa ?? "",
    },
  });
  const editaVeiculo = !!motorista && !motorista.verificado;

  async function onSubmit(data: FormData) {
    setErro(null);
    const { cnhNumero = "", cnhCategoria = "", placa = "", ...base } = data;
    const placaLimpa = placa.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const cnhLimpa = cnhNumero.replace(/\D/g, "");
    if (editaVeiculo) {
      if (cnhLimpa.length < 9 || cnhLimpa.length > 11) return setErro("Número de CNH inválido.");
      if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(placaLimpa)) return setErro("Placa inválida (padrão Mercosul ou antigo).");
      if (!CATEGORIAS.includes(cnhCategoria)) return setErro("Escolha a categoria da CNH.");
    }
    try {
      await atualizarDadosPerfil(perfil.uid, base);
      useAuthStore.getState().setPerfil({ ...perfil, ...base });
      if (editaVeiculo && motorista) {
        const veiculo = { cnhNumero: cnhLimpa, cnhCategoria, placa: placaLimpa };
        await atualizarDadosMotorista(perfil.uid, veiculo);
        // Corrigiu os dados: volta para a fila de conferência.
        useAuthStore
          .getState()
          .setMotorista({ ...motorista, ...veiculo, cnhCategoria: veiculo.cnhCategoria as MotoristaDoc["cnhCategoria"], recusado: false, motivoRecusa: null });
      }
      onOpenChange(false);
    } catch {
      setErro("Não foi possível salvar. Tente novamente.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !isSubmitting && onOpenChange(o)}>
      <DialogContent>
        <DialogTitle className="font-display text-lg font-semibold">Editar dados</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">
          {editaVeiculo ? "Atualize seus dados, a CNH e a placa. Ao salvar, o cadastro volta para a conferência." : "Atualize seu nome, telefone e localização."}
        </DialogDescription>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          {erro && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <Field label="Nome completo" htmlFor="nomeCompleto" error={errors.nomeCompleto?.message}>
            <Input id="nomeCompleto" aria-invalid={!!errors.nomeCompleto} {...register("nomeCompleto")} />
          </Field>

          <Field label="Telefone" htmlFor="telefone" error={errors.telefone?.message}>
            <Input id="telefone" inputMode="tel" aria-invalid={!!errors.telefone} {...register("telefone")} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cidade" htmlFor="cidade" error={errors.cidade?.message}>
              <Input id="cidade" aria-invalid={!!errors.cidade} {...register("cidade")} />
            </Field>
            <Field label="Estado" htmlFor="estado" error={errors.estado?.message}>
              <Select id="estado" aria-invalid={!!errors.estado} {...register("estado")}>
                {ESTADOS.map((uf) => (
                  <option key={uf} value={uf}>{uf}</option>
                ))}
              </Select>
            </Field>
          </div>

          {editaVeiculo && (
            <div className="grid gap-4 border-t border-foreground/[0.08] pt-4 sm:grid-cols-3">
              <Field label="Número da CNH" htmlFor="cnhNumero">
                <Input id="cnhNumero" inputMode="numeric" {...register("cnhNumero")} />
              </Field>
              <Field label="Categoria" htmlFor="cnhCategoria">
                <Select id="cnhCategoria" {...register("cnhCategoria")}>
                  <option value="" disabled>—</option>
                  {CATEGORIAS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Placa" htmlFor="placa">
                <Input id="placa" placeholder="ABC1D23" className="uppercase" {...register("placa")} />
              </Field>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="md" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />} Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
