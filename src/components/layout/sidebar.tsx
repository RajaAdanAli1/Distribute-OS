"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  ClipboardList,
  CheckSquare,
  Wallet,
  Star,
  Users,
  Grid3X3,
  Settings,
  HelpCircle,
  Home,
} from "lucide-react";

const nav = [
  {
    section: "Purchasing",
    items: [
      { href: "/purchase/orders", label: "Purchase Orders", icon: ClipboardList },
      { href: "/purchase/grn-matching", label: "GRN Matching", icon: CheckSquare, badge: 3, badgeTone: "warning" as const },
    ],
  },
  {
    section: "Principal Relations",
    items: [
      { href: "/purchase/principals", label: "Principal Ledger", icon: Wallet },
      { href: "/purchase/claims", label: "Scheme Claims", icon: Star, badge: 2, badgeTone: "danger" as const },
    ],
  },
  {
    section: "Vendor Management",
    items: [
      { href: "/purchase/suppliers", label: "Supplier Performance", icon: Users },
      { href: "/purchase/pricelist", label: "Price List Management", icon: Grid3X3 },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 bottom-0 z-[200] w-[250px] bg-[var(--secondary)] flex flex-col overflow-hidden">
      <div className="h-16 flex items-center px-5 gap-3 border-b border-white/10 shrink-0">
        <div className="w-8 h-8 bg-[var(--primary)] rounded-lg flex items-center justify-center">
          <Home className="w-[18px] h-[18px] text-white" strokeWidth={2.5} />
        </div>
        <span className="font-[family-name:var(--font-display)] font-bold text-lg text-white">
          DistributeOS
        </span>
      </div>

      <div className="mx-3 mt-3 bg-white/[0.06] rounded-lg px-3 py-2">
        <div className="text-xs font-semibold text-[var(--gold)]">Purchase & Principal</div>
        <div className="text-[10px] text-[var(--secondary-text)] mt-0.5">
          Hafeez Brothers Distributors
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {nav.map((group) => (
          <div key={group.section}>
            <div className="text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--secondary-text)] px-4 pt-4 pb-2">
              {group.section}
            </div>
            {group.items.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 h-11 px-4 mx-2 rounded-lg text-[15px] font-medium transition-colors whitespace-nowrap",
                    active
                      ? "bg-[var(--gold)] text-white"
                      : "text-[var(--text-sidebar)] hover:bg-[var(--secondary-mid)] hover:text-white"
                  )}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge != null && (
                    <span
                      className={cn(
                        "text-[10px] h-[18px] px-1.5 rounded-full font-semibold flex items-center",
                        item.badgeTone === "danger"
                          ? "bg-[var(--danger-subtle)] text-[var(--danger)]"
                          : "bg-[var(--warning-subtle)] text-[var(--warning)]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 py-3">
        <div className="flex items-center gap-3 h-11 px-4 mx-2 rounded-lg text-[15px] font-medium text-[var(--text-sidebar)]">
          <Settings className="w-[18px] h-[18px]" /> Settings
        </div>
        <div className="flex items-center gap-3 h-11 px-4 mx-2 rounded-lg text-[15px] font-medium text-[var(--text-sidebar)]">
          <HelpCircle className="w-[18px] h-[18px]" /> Help
        </div>
      </div>
    </aside>
  );
}
