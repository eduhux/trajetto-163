import Link from "next/link";

/** Aviso de aceite exibido logo abaixo do botao de criar conta. */
export function AceiteTermos() {
  return (
    <p className="text-center text-xs leading-relaxed text-muted-foreground">
      Ao criar a conta, você concorda com os{" "}
      <Link href="/termos" target="_blank" className="text-foreground underline underline-offset-2">
        Termos de uso
      </Link>{" "}
      e a{" "}
      <Link href="/privacidade" target="_blank" className="text-foreground underline underline-offset-2">
        Política de Privacidade
      </Link>
      .
    </p>
  );
}
