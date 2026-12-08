import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer [&_.lucide-arrow-right]:transition-transform [&_.lucide-arrow-right]:duration-200 [&:hover_.lucide-arrow-right]:translate-x-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Acao principal: lime da marca sobre carbono
        primary:
          "bg-trajetto text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(11,107,58,0.3)] hover:-translate-y-px hover:bg-trajetto-300 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_20px_-10px_rgba(11,107,58,0.65)] active:translate-y-0 active:scale-[0.97] active:bg-trajetto-500 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]",
        // Premium: ouro com reflexo de luz (estilos em globals.css)
        premium:
          "btn-premium font-semibold hover:-translate-y-px active:translate-y-0 active:scale-[0.97]",
        secondary:
          "bg-secondary text-secondary-foreground hover:-translate-y-px hover:bg-secondary/80 active:translate-y-0 active:scale-[0.97]",
        outline:
          "border border-border bg-transparent hover:-translate-y-px hover:border-trajetto/40 hover:bg-card hover:text-foreground hover:shadow-[0_8px_16px_-10px_rgba(31,36,33,0.35)] active:translate-y-0 active:scale-[0.97] active:shadow-none",
        ghost: "hover:bg-secondary hover:text-secondary-foreground active:scale-[0.97]",
        link: "text-trajetto underline-offset-4 hover:underline",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        sm: "h-9 px-3",
        md: "h-10 px-5",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
