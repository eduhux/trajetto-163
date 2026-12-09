import { ImageResponse } from "next/og";
import { buscarFretePublico } from "@/lib/fretes/frete-publico";
import { formatCurrencyBRL } from "@/lib/utils";

export const runtime = "nodejs";
export const alt = "Frete entre MS, MT, SP e MG · Trajjeto 163";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LIME = "#0b6b3a";
const FUNDO = "#f4f2ec";
const TEXTO = "#1f2421";
const MUTED = "#6b716c";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await buscarFretePublico(id);

  const origem = f ? `${f.cidadeOrigem}, ${f.estadoOrigem}` : "São Paulo";
  const destino = f ? `${f.cidadeDestino}, ${f.estadoDestino}` : "Mato Grosso do Sul";
  const carga = f?.descricaoCarga ?? "Fretes de carga pesada entre MS, MT, SP e MG";
  const valor = !f
    ? ""
    : f.valorACombinar
      ? "A combinar"
      : formatCurrencyBRL(f.valorFrete).replace(/\u00a0/g, " ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: FUNDO,
          padding: 72,
          color: TEXTO,
          fontFamily: "sans-serif",
        }}
      >
        {/* topo: marca */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 34, fontWeight: 800, letterSpacing: 1 }}>
            <span style={{ color: LIME }}>TRAJJETO 163</span>
          </div>
          <div style={{ display: "flex", color: LIME, fontSize: 22, letterSpacing: 4 }}>
            FRETE · MS MT SP MG
          </div>
        </div>

        {/* meio: rota */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span style={{ color: LIME, fontSize: 26, fontWeight: 700, width: 110 }}>DE</span>
            <span style={{ fontSize: 60, fontWeight: 800 }}>{origem}</span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span style={{ color: LIME, fontSize: 26, fontWeight: 700, width: 110 }}>PARA</span>
            <span style={{ fontSize: 60, fontWeight: 800 }}>{destino}</span>
          </div>
          <div style={{ display: "flex", fontSize: 30, color: MUTED, marginTop: 8, maxWidth: 1000 }}>
            {carga}
          </div>
        </div>

        {/* base: valor + cta */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {valor ? (
              <>
                <span style={{ display: "flex", fontSize: 22, color: MUTED, letterSpacing: 2 }}>
                  VALOR DO FRETE
                </span>
                <span style={{ display: "flex", fontSize: 56, fontWeight: 800, color: LIME }}>
                  {valor}
                </span>
              </>
            ) : (
              <span style={{ display: "flex", fontSize: 30, color: TEXTO }}>
                Marketplace de fretes de MS, MT, SP e MG
              </span>
            )}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              border: `2px solid ${LIME}`,
              color: LIME,
              borderRadius: 999,
              padding: "14px 28px",
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            Ver no app
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
