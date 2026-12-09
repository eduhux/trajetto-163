"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Video curto da carreta na estrada, em loop e sem som.
 * So carrega quando chega perto da tela. Quem pediu menos movimento
 * no aparelho ve apenas a foto parada.
 */
export function VideoEstrada({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [carregar, setCarregar] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setCarregar(true);
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { rootMargin: "300px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (carregar) ref.current?.load();
  }, [carregar]);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster="/estrada-carreta.webp"
      aria-label="Carreta baú seguindo pela rodovia no fim da tarde"
      onLoadedData={(e) => e.currentTarget.play().catch(() => {})}
      className={className}
    >
      {carregar && (
        <>
          <source src="/estrada-carreta.webm" type="video/webm" />
          <source src="/estrada-carreta.mp4" type="video/mp4" />
        </>
      )}
    </video>
  );
}
