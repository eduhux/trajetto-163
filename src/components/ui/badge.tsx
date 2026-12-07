import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "border-transparent bg-secondary text-secondary-foreground",
        lime: "border-trajetto/25 bg-trajetto/[0.08] text-trajetto",
        rodovia: "border-rodovia-400/30 bg-rodovia-400/10 text-rodovia-400",
        success: "border-[#15803d]/25 bg-[#15803d]/[0.08] text-[#15803d]",
        destructive: "border-destructive/40 bg-destructive/10 text-destructive",
        outline: "border-foreground/[0.1] text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
