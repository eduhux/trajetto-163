import type { NextConfig } from "next";

/**
 * Cabeçalhos de segurança em todas as páginas:
 * - ninguém pode embutir o site escondido em outra página (golpe de clique falso);
 * - o navegador não "adivinha" tipo de arquivo;
 * - sempre HTTPS;
 * - câmera e microfone desligados; localização só pelo próprio site.
 */
const cabecalhosSeguranca = [
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Endereço antigo leva para o domínio próprio. As rotas /api ficam de fora
  // para o aviso de pagamento do Mercado Pago continuar chegando.
  async redirects() {
    return [
      // Links curtos das redes sociais: levam para a página inicial marcando a origem.
      ...[
        ["ig", "instagram"],
        ["tt", "tiktok"],
        ["yt", "youtube"],
        ["fb", "facebook"],
      ].map(([curto, origem]) => ({
        source: `/${curto}`,
        destination: `/?origem=${origem}`,
        permanent: false,
      })),
      {
        source: "/:caminho((?!api/).*)",
        has: [{ type: "host", value: "trajetto-163.vercel.app" }],
        destination: "https://trajjeto163.com.br/:caminho",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: cabecalhosSeguranca }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // Coloca título e imagem de prévia já no início da página, para todos.
  // O WhatsApp (principalmente no computador) só lê o começo do HTML; sem isso
  // o link do frete aparecia sem foto e sem título.
  htmlLimitedBots: /.*/,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
