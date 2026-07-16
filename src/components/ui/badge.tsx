import { cn } from "@/lib/utils";

type BadgeTone = "success" | "warning" | "danger" | "info" | "gold" | "primary" | "muted";

const tones: Record<BadgeTone, string> = {
  success: "bg-[var(--success-subtle)] text-[var(--success)] before:bg-[var(--success)]",
  warning: "bg-[var(--warning-subtle)] text-[var(--warning)] before:bg-[var(--warning)]",
  danger: "bg-[var(--danger-subtle)] text-[var(--danger)] before:bg-[var(--danger)]",
  info: "bg-[var(--info-subtle)] text-[var(--info)] before:bg-[var(--info)]",
  gold: "bg-[var(--gold-subtle)] text-[var(--gold)] before:bg-[var(--gold)]",
  primary: "bg-[var(--primary-subtle)] text-[var(--primary)] before:bg-[var(--primary)]",
  muted: "bg-[#F1F5F9] text-[var(--text-muted)] before:bg-[#94A3B8]",
};

export function Badge({
  children,
  tone = "muted",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 h-[22px] px-2.5 text-[11px] font-semibold tracking-wide rounded-full",
        "before:content-[''] before:w-1.5 before:h-1.5 before:rounded-full before:shrink-0",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
