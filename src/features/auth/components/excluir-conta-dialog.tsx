"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { auth } from "@/lib/firebase/client";
import { sair } from "@/features/auth/services/auth-service";

const CONFIRMACAO = "EXCLUIR";

/** Janela de confirmacao para excluir a conta de vez. */
export function ExcluirContaDialog({
  open,
  onOpenChange,
  temPremium,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  temPremium: boolean;
}) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const liberado = texto.trim().toUpperCase() === CONFIRMACAO;

  async function excluir() {
    const user = auth.currentUser;
    if (!user || !liberado) return;
    setErro(null);
    setExcluindo(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/conta/excluir", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ confirmacao: texto }),
      });
      const data = (await res.json().catch(() => ({}))) as { erro?: string };
      if (!res.ok) {
        setErro(data.erro ?? "Não foi possível excluir a conta. Tente de novo.");
        setExcluindo(false);
        return;
      }
      await sair().catch(() => undefined);
      router.replace("/conta-excluida");
    } catch {
      setErro("Não foi possível excluir a conta. Confira sua internet e tente de novo.");
      setExcluindo(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (excluindo) return;
        if (!v) {
          setTexto("");
          setErro(null);
        }
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogTitle>Excluir sua conta</DialogTitle>
        <DialogDescription>
          Essa ação é definitiva e não pode ser desfeita.
        </DialogDescription>

        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/85">
          <li>Seu perfil, telefone, CPF ou CNPJ e fotos são apagados.</li>
          <li>Seus fretes ativos são encerrados e somem da busca.</li>
          <li>
            Nas conversas e avaliações, seu nome é trocado por &quot;Usuário excluído&quot;.
            A outra pessoa continua vendo o histórico da negociação.
          </li>
          {temPremium && (
            <li>Sua assinatura Premium é cancelada e não haverá novas cobranças.</li>
          )}
          <li>Você sai do site e não consegue mais entrar com esse login.</li>
        </ul>

        <label className="mt-5 block text-sm font-medium" htmlFor="confirmar-exclusao">
          Para confirmar, digite {CONFIRMACAO}
        </label>
        <Input
          id="confirmar-exclusao"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          disabled={excluindo}
          className="mt-2"
          placeholder={CONFIRMACAO}
        />

        {erro && (
          <p className="mt-3 flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {erro}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={excluindo}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={excluir} disabled={!liberado || excluindo}>
            {excluindo && <Loader2 className="size-4 animate-spin" />}
            {excluindo ? "Excluindo..." : "Excluir minha conta"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
