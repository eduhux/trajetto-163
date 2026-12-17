import type { Metadata } from "next";
import { SiteHeader } from "@/components/landing/site-header";
import { FaixaRodovias } from "@/features/rodovias/faixa-rodovias";
import { Hero } from "@/components/landing/hero";
import { Numeros } from "@/components/landing/numeros";
import { Manifesto } from "@/components/landing/manifesto";
import { CartaCorredor } from "@/components/landing/carta-corredor";
import { ComoFunciona } from "@/components/landing/como-funciona";
import { Recursos } from "@/components/landing/recursos";
import { Planos } from "@/components/landing/planos";
import { CtaFinal } from "@/components/landing/cta-final";
import { SiteFooter } from "@/components/landing/site-footer";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SITE = process.env.NEXT_PUBLIC_APP_URL ?? "https://trajjeto163.com.br";

/** Dados estruturados: ajudam o Google a entender quem é o site. */
const DADOS_ESTRUTURADOS = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#organizacao`,
      name: "Trajjeto 163",
      url: SITE,
      logo: `${SITE}/icon-512.png`,
      email: "trajjeto163@gmail.com",
      areaServed: { "@type": "Country", name: "Brasil" },
      description:
        "Marketplace de fretes de carga pesada no Brasil inteiro. Embarcadores e motoristas conectados direto, sem comissão.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#site`,
      name: "Trajjeto 163",
      url: SITE,
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE}/#organizacao` },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(DADOS_ESTRUTURADOS) }}
      />
      <div className="relative z-10">
        <SiteHeader />
        <main>
          <Hero />
          <div className="container -mt-4 mb-10 max-w-4xl">
            <FaixaRodovias />
          </div>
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
