import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-white border border-[var(--border)] rounded-[12px] shadow-[0_1px_3px_rgba(15,23,42,0.06)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-5 border-b border-[var(--border)]">
      <div className="flex flex-col gap-0.5">
        <div className="font-[family-name:var(--font-display)] font-semibold text-base text-[var(--text)]">
          {title}
        </div>
        {subtitle && <div className="text-xs text-[var(--text-muted)]">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

export function KpiCard({
  icon,
  iconBg,
  value,
  label,
  delta,
  deltaUp,
  accent,
}: {
  icon: React.ReactNode;
  iconBg: string;
  value: React.ReactNode;
  label: string;
  delta?: string;
  deltaUp?: boolean;
  accent?: string;
}) {
  return (
    <div
      className={cn(
        "bg-white border border-[var(--border)] rounded-[12px] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]",
        accent
      )}
    >
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center mb-4", iconBg)}>
        {icon}
      </div>
      <div className="font-[family-name:var(--font-display)] font-extrabold text-[32px] text-[var(--text)] leading-tight">
        {value}
      </div>
      <div className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider mt-1">
        {label}
      </div>
      {delta && (
        <div
          className={cn(
            "text-xs font-medium mt-2",
            deltaUp ? "text-[var(--success)]" : "text-[var(--danger)]"
          )}
        >
          {delta}
        </div>
      )}
    </div>
  );
}
