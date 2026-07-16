"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  Pagination,
  Table,
  THead,
  Th,
  Td,
} from "@/components/ui/data-table";
import { formatPkr, formatPkrCompact } from "@/lib/money";
import { apiGet } from "@/lib/client-api";

type Principal = {
  id: string;
  name: string;
};

type LedgerEntry = {
  id: string;
  description: string;
  amount: number;
  isDebit: boolean;
  runningBalance: number;
  entryDate: string;
  referenceId: string | null;
};

const DEMO_PRINCIPAL: Principal = {
  id: "p1",
  name: "Frito-Lay Pakistan",
};

const DEMO_ENTRIES: LedgerEntry[] = [
  {
    id: "e1",
    description: "Goods received — PO-2026-0310",
    amount: 89424000,
    isDebit: true,
    runningBalance: 184000000,
    entryDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    referenceId: "GRN-2026-0846",
  },
  {
    id: "e2",
    description: "Payment made — Bank Transfer",
    amount: 60000000,
    isDebit: false,
    runningBalance: 94576000,
    entryDate: new Date(Date.now() - 9 * 86400000).toISOString(),
    referenceId: "PAY-PRN-0042",
  },
  {
    id: "e3",
    description: "Scheme claim credit note — approved",
    amount: 4200000,
    isDebit: false,
    runningBalance: 154576000,
    entryDate: new Date(Date.now() - 12 * 86400000).toISOString(),
    referenceId: "CLM-PRN-0018",
  },
  {
    id: "e4",
    description: "Goods received — PO-2026-0298",
    amount: 72000000,
    isDebit: true,
    runningBalance: 158776000,
    entryDate: new Date(Date.now() - 18 * 86400000).toISOString(),
    referenceId: "GRN-2026-0820",
  },
];

function relativeDate(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 1) return "1 day ago";
  return `${days} days ago`;
}

export default function PrincipalLedgerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const principalId = params.id;

  const [principal, setPrincipal] = useState<Principal>(DEMO_PRINCIPAL);
  const [entries, setEntries] = useState<LedgerEntry[]>(DEMO_ENTRIES);
  const [balance, setBalance] = useState(184000000);
  const [ytdPurchases, setYtdPurchases] = useState(1840000000);
  const [total, setTotal] = useState(DEMO_ENTRIES.length);
  const [page, setPage] = useState(1);
  const [principals, setPrincipals] = useState<Principal[]>([DEMO_PRINCIPAL]);

  const pageSize = 10;

  const loadPrincipals = useCallback(async () => {
    const res = await apiGet<Principal[]>("/api/purchase/principals");
    if (res.data?.length) setPrincipals(res.data);
  }, []);

  const loadLedger = useCallback(async () => {
    const res = await apiGet<{
      principal: Principal;
      balance: number;
      ytdPurchases: number;
      entries: LedgerEntry[];
      total: number;
    }>(`/api/purchase/principals/${principalId}/ledger?page=${page}&pageSize=${pageSize}`);

    if (res.data) {
      if (res.data.principal) setPrincipal(res.data.principal);
      if (res.data.entries?.length) {
        setEntries(res.data.entries);
        setTotal(res.data.total);
      }
      setBalance(res.data.balance);
      setYtdPurchases(res.data.ytdPurchases);
    }
  }, [principalId, page]);

  useEffect(() => {
    loadPrincipals().catch(() => undefined);
  }, [loadPrincipals]);

  useEffect(() => {
    loadLedger().catch(() => undefined);
  }, [loadLedger]);

  const pageRows = useMemo(() => {
    if (entries !== DEMO_ENTRIES) return entries;
    return entries.slice((page - 1) * pageSize, page * pageSize);
  }, [entries, page]);

  const displayTotal = entries === DEMO_ENTRIES ? entries.length : total;

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="text-xs text-[var(--text-muted)] mb-1">
            <Link href="/purchase/principals" className="hover:text-[var(--primary)]">
              Principals
            </Link>
            {" / "}
            {principal.name}
          </div>
          <h2 className="font-[family-name:var(--font-display)] font-bold text-[22px] text-[var(--text)]">
            Principal Ledger
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Full transaction history — purchases, payments, claims
          </p>
        </div>
        <div className="flex gap-2">
          <select
            className="h-10 px-3 rounded-lg border border-[var(--border)] bg-white w-[220px] text-sm"
            value={principalId}
            onChange={(e) => router.push(`/purchase/principals/${e.target.value}`)}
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
              <div className="text-sm text-[var(--secondary-text)]">{principal.name}</div>
              <div className="font-[family-name:var(--font-display)] font-extrabold text-[28px] mt-1">
                PKR {formatPkr(balance)}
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
            <strong className="text-white">PKR {formatPkrCompact(ytdPurchases)}</strong>
          </div>
          <div className="mt-3 flex justify-between text-sm text-[var(--secondary-text)]">
            <span>
              Credit Terms: <strong className="text-white">45 days</strong>
            </span>
            <span>
              Next Payment Due: <strong className="text-white">12 Jul</strong>
            </span>
          </div>
          <Button variant="gold" size="sm" className="w-full mt-4 justify-center">
            Record Payment
          </Button>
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

      <DataTable>
        <Table>
          <THead>
            <Th>Date</Th>
            <Th>Reference</Th>
            <Th>Description</Th>
            <Th align="right">Debit (PKR)</Th>
            <Th align="right">Credit (PKR)</Th>
            <Th align="right">Balance (PKR)</Th>
          </THead>
          <tbody>
            {pageRows.map((entry) => (
              <tr key={entry.id}>
                <Td className="text-xs">{relativeDate(entry.entryDate)}</Td>
                <Td mono>{entry.referenceId ?? "—"}</Td>
                <Td>{entry.description}</Td>
                <Td align="right" mono className="text-[var(--danger)]">
                  {entry.isDebit ? formatPkr(entry.amount) : "—"}
                </Td>
                <Td align="right" mono className="text-[var(--success)]">
                  {!entry.isDebit ? formatPkr(entry.amount) : "—"}
                </Td>
                <Td align="right" mono className="font-semibold">
                  {formatPkr(entry.runningBalance)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          page={page}
          pageSize={pageSize}
          total={displayTotal}
          onPage={setPage}
        />
      </DataTable>
    </div>
  );
}
