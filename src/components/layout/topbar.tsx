"use client";

import { Search, Bell } from "lucide-react";

const titles: Record<string, { title: string; crumb: string }> = {
  "/purchase/orders": {
    title: "Purchase Order Management",
    crumb: "Purchase & Principal → Purchasing → POs",
  },
  "/purchase/grn-matching": {
    title: "GRN Matching",
    crumb: "Purchase & Principal → Purchasing → GRN Match",
  },
  "/purchase/principals": {
    title: "Principal Ledger",
    crumb: "Purchase & Principal → Principal Relations → Ledger",
  },
  "/purchase/claims": {
    title: "Scheme Claims",
    crumb: "Purchase & Principal → Principal Relations → Claims",
  },
  "/purchase/suppliers": {
    title: "Supplier Performance",
    crumb: "Purchase & Principal → Vendor Management → Scorecard",
  },
  "/purchase/pricelist": {
    title: "Price List Management",
    crumb: "Purchase & Principal → Vendor Management → Price Lists",
  },
};

export function Topbar({ pathname }: { pathname: string }) {
  const meta =
    Object.entries(titles).find(([k]) => pathname.startsWith(k))?.[1] ??
    titles["/purchase/orders"];

  return (
    <header className="fixed top-0 left-[250px] right-0 h-16 bg-white border-b border-[var(--border)] shadow-[0_1px_3px_rgba(15,23,42,0.06)] z-[100] flex items-center px-6 gap-4 after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[3px] after:bg-[var(--gold)]">
      <div className="flex-1">
        <h1 className="font-[family-name:var(--font-display)] font-bold text-lg text-[var(--text)] leading-tight">
          {meta.title}
        </h1>
        <div className="text-xs text-[var(--text-muted)] mt-0.5">{meta.crumb}</div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface3)]"
        >
          <Search className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface3)] relative"
        >
          <Bell className="w-[18px] h-[18px]" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--danger)] rounded-full border-2 border-white" />
        </button>
        <div className="w-px h-6 bg-[var(--border)] mx-2" />
        <div className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-[var(--surface3)]">
          <div className="w-8 h-8 rounded-full bg-[var(--gold-subtle)] flex items-center justify-center text-xs font-semibold text-[var(--gold)]">
            RM
          </div>
          <span className="text-sm font-medium text-[var(--text)]">Rizwan Mehmood</span>
        </div>
      </div>
    </header>
  );
}
