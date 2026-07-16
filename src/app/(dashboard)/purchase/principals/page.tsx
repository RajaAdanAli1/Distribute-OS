"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPkr, formatPkrCompact } from "@/lib/money";
import { apiGet } from "@/lib/client-api";

type Principal = {
  id: string;
  name: string;
};

type LedgerPreview = {
  balance: number;
  ytdPurchases: number;
};

const DEMO_PRINCIPALS: Principal[] = [
  { id: "p1", name: "Frito-Lay Pakistan" },
  { id: "p2", name: "Pepsi-Cola Intl." },
  { id: "p3", name: "Engro Foods" },
  { id: "p4", name: "Nestle Pakistan" },
];

const DEMO_PREVIEW: LedgerPreview = {
  balance: 184000000,
  ytdPurchases: 1840000000,
};

export default function PrincipalsPage() {
  const [principals, setPrincipals] = useState<Principal[]>(DEMO_PRINCIPALS);
  const [selectedId, setSelectedId] = useState(DEMO_PRINCIPALS[0].id);
  const [preview, setPreview] = useState<LedgerPreview>(DEMO_PREVIEW);

  const loadPrincipals = useCallback(async () => {
    const res = await apiGet<Principal[]>("/api/purchase/principals");
    if (res.data?.length) {
      setPrincipals(res.data);
      setSelectedId((prev) =>
        res.data!.some((p) => p.id === prev) ? prev : res.data![0].id
      );
    }
  }, []);

  const loadPreview = useCallback(async (id: string) => {
    const res = await apiGet<{ balance: number; ytdPurchases: number }>(
      `/api/purchase/principals/${id}/ledger?page=1&pageSize=1`
    );
    if (res.data) {
      setPreview({
        balance: res.data.balance,
        ytdPurchases: res.data.ytdPurchases,
      });
    }
  }, []);

  useEffect(() => {
    loadPrincipals().catch(() => undefined);
  }, [loadPrincipals]);

  useEffect(() => {
    loadPreview(selectedId).catch(() => undefined);
  }, [selectedId, loadPreview]);

  const selected = principals.find((p) => p.id === selectedId) ?? principals[0];

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] font-bold text-[22px] text-[var(--text)]">
            Principal Ledger
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Full transaction history per manufacturer / principal — purchases, payments,
            claims
          </p>
        </div>
        <div className="flex gap-2">
          <select
            className="h-10 px-3 rounded-lg border border-[var(--border)] bg-white w-[220px] text-sm"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {principals.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Button variant="secondary">
            <Download className="w-4 h-4" /> Export Statement
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[380px_1fr] gap-5 mb-6">
        <div className="rounded-[12px] bg-[var(--secondary)] p-5 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm text-[var(--secondary-text)]">
                {selected?.name ?? "—"}
              </div>
              <div className="font-[family-name:var(--font-display)] font-extrabold text-[28px] mt-1">
                PKR {formatPkr(preview.balance)}
              </div>
            </div>
            <Badge
              tone="gold"
              className="bg-[rgba(212,130,10,0.20)] text-[#F4C26B] before:bg-[#F4C26B]"
            >
              Payable
            </Badge>
          </div>
          <div className="mt-4 text-sm text-[var(--secondary-text)]">
            YTD Purchases:{" "}
            <strong className="text-white">
              PKR {formatPkrCompact(preview.ytdPurchases)}
            </strong>
          </div>
          <div className="mt-3 flex justify-between text-sm text-[var(--secondary-text)]">
            <span>
              Credit Terms: <strong className="text-white">45 days</strong>
            </span>
            <span>
              Next Payment Due: <strong className="text-white">12 Jul</strong>
            </span>
          </div>
          <Link href={`/purchase/principals/${selectedId}`}>
            <Button variant="gold" size="sm" className="w-full mt-4 justify-center">
              View Full Ledger
            </Button>
          </Link>
        </div>

        <div className="bg-white border border-[var(--border)] rounded-[12px] shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className="px-5 py-5 border-b border-[var(--border)]">
            <div className="font-[family-name:var(--font-display)] font-semibold text-base">
              YTD Purchase Trend
            </div>
          </div>
          <div className="p-5 pt-4">
            <svg width="100%" height="180" viewBox="0 0 600 180" preserveAspectRatio="none">
              <line x1="0" y1="150" x2="600" y2="150" stroke="var(--border)" strokeWidth="1" />
              <line
                x1="0"
                y1="100"
                x2="600"
                y2="100"
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
              <line
                x1="0"
                y1="50"
                x2="600"
                y2="50"
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
              <polyline
                fill="none"
                stroke="var(--gold)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="30,120 110,105 190,95 270,70 350,80 430,55 510,42"
              />
              <polygon
                fill="rgba(212,130,10,0.08)"
                points="30,120 110,105 190,95 270,70 350,80 430,55 510,42 510,150 30,150"
              />
            </svg>
            <div className="flex justify-between px-6 mt-1">
              {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"].map((m) => (
                <span key={m} className="text-[10px] text-[var(--text-muted)]">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="text-sm text-[var(--text-muted)]">
        Select a principal above or{" "}
        <Link
          href={`/purchase/principals/${selectedId}`}
          className="text-[var(--primary)] font-medium hover:underline"
        >
          open the full ledger
        </Link>{" "}
        for debit/credit transactions and running balance.
      </p>
    </div>
  );
}
