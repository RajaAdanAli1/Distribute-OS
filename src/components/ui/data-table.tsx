"use client";

import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

export function DataTableToolbar({
  search,
  onSearch,
  searchPlaceholder = "Search…",
  filters,
  activeFilter,
  onFilter,
  right,
}: {
  search: string;
  onSearch: (v: string) => void;
  searchPlaceholder?: string;
  filters?: { id: string; label: string }[];
  activeFilter?: string;
  onFilter?: (id: string) => void;
  right?: React.ReactNode;
}) {
  return (
    <div className="h-[52px] px-5 border-b border-[var(--border)] flex items-center gap-3">
      <div className="flex items-center gap-3 flex-1">
        <div className="flex items-center gap-2 h-9 px-3 bg-[var(--surface2)] border-[1.5px] border-[var(--border)] rounded-lg min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="border-none bg-transparent text-sm text-[var(--text)] outline-none w-full placeholder:text-[var(--text-muted)]"
          />
        </div>
        {filters?.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onFilter?.(f.id)}
            className={cn(
              "inline-flex items-center h-[30px] px-3 rounded-full text-xs border transition-colors",
              activeFilter === f.id
                ? "bg-[var(--gold-subtle)] border-[var(--gold)] text-[var(--gold)]"
                : "bg-[var(--surface2)] border-[var(--border)] text-[var(--text-dim)] hover:bg-[var(--surface3)]"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {right}
    </div>
  );
}

export function DataTable({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-white border border-[var(--border)] rounded-[12px] overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.06)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Table({ children }: { children: React.ReactNode }) {
  return <table className="w-full border-collapse">{children}</table>;
}

export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead>
      <tr className="h-10 bg-[var(--surface2)] border-b-[1.5px] border-[var(--border-strong)]">
        {children}
      </tr>
    </thead>
  );
}

export function Th({
  children,
  align = "left",
  sortable,
  sorted,
  onSort,
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  sortable?: boolean;
  sorted?: "asc" | "desc" | false;
  onSort?: () => void;
}) {
  return (
    <th
      className={cn(
        "px-5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]",
        align === "right" && "text-right",
        sortable && "cursor-pointer select-none hover:text-[var(--text)]"
      )}
      onClick={sortable ? onSort : undefined}
    >
      {children}
      {sorted === "asc" && " ↑"}
      {sorted === "desc" && " ↓"}
    </th>
  );
}

export function Td({
  children,
  align = "left",
  mono,
  className,
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  mono?: boolean;
  className?: string;
}) {
  return (
    <td
      className={cn(
        "px-5 py-3.5 text-sm border-b border-[var(--border)] text-[var(--text)]",
        align === "right" && "text-right",
        mono && "font-[family-name:var(--font-mono)] text-[12px]",
        className
      )}
    >
      {children}
    </td>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="h-12 px-5 flex items-center justify-between border-t border-[var(--border)]">
      <div className="text-xs text-[var(--text-muted)]">
        Showing {from}–{to} of {total}
      </div>
      <div className="flex items-center gap-1">
        <PageBtn disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ←
        </PageBtn>
        {Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1).map((p) => (
          <PageBtn key={p} active={p === page} onClick={() => onPage(p)}>
            {p}
          </PageBtn>
        ))}
        <PageBtn disabled={page >= pages} onClick={() => onPage(page + 1)}>
          →
        </PageBtn>
      </div>
    </div>
  );
}

function PageBtn({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "w-8 h-8 rounded-md text-xs font-medium flex items-center justify-center transition-colors",
        active
          ? "bg-[var(--gold)] text-white"
          : "text-[var(--text-muted)] hover:bg-[var(--surface3)]",
        disabled && "opacity-40 pointer-events-none"
      )}
    >
      {children}
    </button>
  );
}
