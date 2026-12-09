import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Trajjeto 163: fretes de carga pesada entre MS, MT, SP e MG";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPEL = "#f4f2ec";
const GRAFITE = "#1f2421";
const VERDE = "#0b6b3a";
const MUTED = "#6b716c";

/** Imagem que aparece quando alguém compartilha o site (WhatsApp, Google, redes). */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: PAPEL,
          padding: 72,
          color: GRAFITE,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 800, color: VERDE, letterSpacing: 1 }}>
            TRAJJETO 163
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              color: "#fff",
              backgroundColor: GRAFITE,
              borderRadius: 999,
              padding: "10px 22px",
              letterSpacing: 3,
            }}
          >
            MS · MT · SP · MG
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, maxWidth: 1000 }}>
            Carga pesada rodando entre todas as cidades
          </div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, color: VERDE }}>
            de MS, MT, SP e MG
          </div>
          <div style={{ display: "flex", fontSize: 30, color: MUTED, marginTop: 24 }}>
            Quem tem carga encontra quem roda de carreta, sem atravessador e sem comissão.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: MUTED }}>
          <div style={{ display: "flex", width: 14, height: 14, borderRadius: 999, backgroundColor: VERDE }} />
          trajjeto163.com.br
        </div>
      </div>
    ),
    { ...size },
  );
}
