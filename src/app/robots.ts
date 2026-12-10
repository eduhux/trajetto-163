import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_APP_URL ?? "https://trajjeto163.com.br";

/** O Google pode ler a vitrine e os fretes públicos; a área logada fica de fora. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/painel",
          "/alertas",
          "/assinatura",
          "/custo-viagem",
          "/frete-liquido",
          "/fretes",
          "/mensagens",
          "/meus-fretes",
          "/perfil",
          "/planos",
          "/publicar",
          "/realizados",
          "/viagens",
          "/disponivel",
          "/caminhoes",
          "/completar-cadastro",
          "/acompanhar/",
          "/conta-excluida",
        ],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
