import type { Metadata } from "next";
import { PlanosCheckout } from "@/features/assinaturas/components/planos-checkout";

export const metadata: Metadata = { title: "Planos" };

export default function PlanosPage() {
  return (
    <main className="container max-w-3xl py-10">
      <h1 className="font-display text-3xl font-medium tracking-tight">Plano Pro</h1>
      <p className="mt-1 text-muted-foreground">
        O Trajjeto é grátis para usar. O Pro é para quem quer sair na frente.
      </p>
      <div className="mt-8">
        <PlanosCheckout />
      </div>
    </main>
  );
}
