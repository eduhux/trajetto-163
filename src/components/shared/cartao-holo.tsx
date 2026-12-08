"use client";

import { useRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Cartão com brilho dourado que acompanha o mouse, como uma carta holográfica.
 * Usado só no que é Premium, para não virar enfeite em todo canto.
 */
export function CartaoHolo({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);

  function mover(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  return (
    <div
      ref={ref}
      onPointerMove={mover}
      className={cn("holo premium-borda premium-brilho", className)}
      {...props}
    >
      {children}
    </div>
  );
}
