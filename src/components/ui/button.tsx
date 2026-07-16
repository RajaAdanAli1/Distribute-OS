import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "gold" | "secondary" | "danger" | "ghost" | "warning" | "success";
type Size = "default" | "sm";

const variants: Record<Variant, string> = {
  primary: "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] hover:shadow-[0_2px_8px_rgba(21,88,214,0.30)]",
  gold: "bg-[var(--gold)] text-white hover:shadow-[0_2px_8px_rgba(212,130,10,0.30)]",
  secondary: "bg-transparent text-[var(--primary)] border-[1.5px] border-[var(--border-strong)] hover:bg-[var(--primary-subtle)] hover:border-[var(--primary)]",
  danger: "bg-[var(--danger)] text-white hover:bg-[#A93226]",
  ghost: "bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface3)] hover:text-[var(--text)]",
  warning: "bg-[var(--warning)] text-white hover:bg-[#A85A08]",
  success: "bg-[var(--success)] text-white hover:bg-[#096840]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center gap-2 font-medium rounded-lg whitespace-nowrap transition-all disabled:opacity-50 disabled:pointer-events-none",
        size === "default" ? "h-10 px-5 text-sm" : "h-8 px-3 text-xs",
        variants[variant],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
