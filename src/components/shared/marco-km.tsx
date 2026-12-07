import { cn } from "@/lib/utils";

/**
 * Assinatura da marca: marco quilometrico da BR-163.
 * A home e uma viagem: comeca no km 0 e chega no km 163.
 */
export function MarcoKm({
  km,
  rotulo,
  className,
}: {
  km: number;
  rotulo: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <span className="inline-flex flex-col items-center rounded-[4px] border border-foreground/[0.14] bg-secondary px-1.5 pb-0.5 pt-1 font-mono leading-none">
        <span className="text-[10px] text-muted-foreground">km</span>
        <span className="tabular mt-0.5 text-xs font-medium text-foreground">
          {String(km).padStart(3, "0")}
        </span>
      </span>
      <span className="text-sm text-muted-foreground">{rotulo}</span>
    </span>
  );
}

/** Selo no formato do escudo das rodovias federais. */
export function SeloBR163({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 44"
      className={cn("h-7 w-auto", className)}
      role="img"
      aria-label="BR-163"
    >
      <path
        d="M4 3h32a1 1 0 0 1 1 1v20c0 9-7.5 14.5-17 17C10.5 38.5 3 33 3 24V4a1 1 0 0 1 1-1z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <text x="20" y="17" textAnchor="middle" fontSize="8" fontWeight="600" fill="currentColor" fontFamily="var(--font-mono)">
        BR
      </text>
      <text x="20" y="29" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" fontFamily="var(--font-mono)">
        163
      </text>
    </svg>
  );
}
