import type { Metadata } from "next";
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
      areaServed: ["Mato Grosso do Sul", "Mato Grosso", "São Paulo", "Minas Gerais"],
      description:
        "Marketplace de fretes de carga pesada entre MS, MT, SP e MG. Embarcadores e motoristas conectados direto, sem comissão.",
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
