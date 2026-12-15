import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { CapturaOrigem } from "@/components/shared/captura-origem";
import { AuthProvider } from "@/components/providers/auth-provider";

// Barlow nasceu das placas de rodovia: combina com o mundo da BR-163
const sans = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

// Serifa italica so para o destaque de titulos (secao de numeros)
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  variable: "--font-serif",
  display: "swap",
});

const display = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Trajjeto 163: fretes de carga pesada no Brasil",
    template: "%s | Trajjeto 163",
  },
  description:
    "O marketplace de fretes de carga pesada do Brasil inteiro. Motoristas e empresas conectados direto, pelo WhatsApp ou pelo chat, sem comissão.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://trajjeto163.com.br",
  ),
  applicationName: "Trajjeto 163",
  keywords: [
    "frete",
    "fretes",
    "frete carreta",
    "carga pesada",
    "frete de retorno",
    "frete caminhão",
    "frete Brasil",
    "frete MS",
    "frete MT",
    "frete SP",
    "frete MG",
    "frete PR",
    "frete GO",
    "frete BA",
    "fretes de retorno",
    "marketplace de fretes",
    "BR-163",
    "piso ANTT",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Trajjeto 163",
    url: "/",
    title: "Trajjeto 163: fretes de carga pesada no Brasil",
    description:
      "Quem tem carga encontra quem roda de carreta, direto e sem comissão. Alerta de frete na rota, custo da viagem e piso ANTT.",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  verification: process.env.NEXT_PUBLIC_GOOGLE_VERIFICACAO
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICACAO }
    : undefined,
};

export const viewport: Viewport = {
  themeColor: "#f4f2ec",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${sans.variable} ${mono.variable} ${display.variable} ${serif.variable} font-sans`}>
        <CapturaOrigem />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
