import { SiteHeader } from "@/components/landing/site-header";
import { Hero } from "@/components/landing/hero";
import { Numeros } from "@/components/landing/numeros";
import { Manifesto } from "@/components/landing/manifesto";
import { CartaCorredor } from "@/components/landing/carta-corredor";
import { ComoFunciona } from "@/components/landing/como-funciona";
import { Recursos } from "@/components/landing/recursos";
import { Planos } from "@/components/landing/planos";
import { CtaFinal } from "@/components/landing/cta-final";
import { SiteFooter } from "@/components/landing/site-footer";

export default function HomePage() {
  return (
    <>
      <div className="relative z-10">
        <SiteHeader />
        <main>
          <Hero />
          <Numeros />
          <Manifesto />
          <CartaCorredor />
          <ComoFunciona />
          <Recursos />
          <Planos />
          <CtaFinal />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
