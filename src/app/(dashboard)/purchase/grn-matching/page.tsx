"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, KpiCard } from "@/components/ui/card";
import {
  DataTable,
  DataTableToolbar,
  Pagination,
  Table,
  THead,
  Th,
  Td,
} from "@/components/ui/data-table";
import { formatPkr, formatPkrCompact } from "@/lib/money";
import { apiGet, apiSend } from "@/lib/client-api";

type GrnRow = {
  id: string;
  grnNumber: string;
  purchaseOrder: { poNumber: string; totalValue: number };
  principal: { name: string };
  matchResult?: { status: string } | null;
  totalValue?: number;
};

type GrnKpis = {
  matchedCount: number;
  varianceCount: number;
  matchedValue?: number;
};

const DEMO_KPIS: GrnKpis = {
  matchedCount: 41,
  varianceCount: 3,
  matchedValue: 386000000,
};

const DEMO_ROWS: GrnRow[] = [
  {
    id: "g1",
    grnNumber: "GRN-2026-0845",
    purchaseOrder: { poNumber: "PO-2026-0305", totalValue: 70200000 },
    principal: { name: "Engro Foods" },
    totalValue: 71130000,
    matchResult: { status: "VARIANCE" },
  },
  {
    id: "g2",
    grnNumber: "GRN-2026-0846",
    purchaseOrder: { poNumber: "PO-2026-0310", totalValue: 89424000 },
    principal: { name: "Frito-Lay Pakistan" },
    totalValue: 89424000,
    matchResult: { status: "MATCHED" },
  },
  {
    id: "g3",
    grnNumber: "GRN-2026-0841",
    purchaseOrder: { poNumber: "PO-2026-0299", totalValue: 36000000 },
    principal: { name: "National Foods" },
    totalValue: 34200000,
    matchResult: { status: "VARIANCE" },
  },
  {
    id: "g4",
    grnNumber: "GRN-2026-0838",
    purchaseOrder: { poNumber: "PO-2026-0294", totalValue: 54000000 },
    principal: { name: "Nestle Pakistan" },
    totalValue: 54000000,
    matchResult: { status: "MATCHED" },
  },
];

const VARIANCE_LINES = [
  {
    sku: "Olpers Full Cream 1L × 12",
    poQty: 120,
    grnQty: 120,
    poPrice: 380000,
    invoicePrice: 395000,
    variance: "+PKR 150/ctn",
    tone: "danger" as const,
  },
  {
    sku: "Olpers Lite 1L × 12",
    poQty: 60,
    grnQty: 54,
    poPrice: 390000,
    invoicePrice: 390000,
    variance: "-6 ctns Qty",
    tone: "warning" as const,
  },
];

function matchStatus(row: GrnRow) {
  return row.matchResult?.status ?? "PENDING";
}

export default function GrnMatchingPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<GrnRow[]>(DEMO_ROWS);
  const [kpis, setKpis] = useState<GrnKpis>(DEMO_KPIS);
  const [total, setTotal] = useState(DEMO_ROWS.length);
  const [toast, setToast] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<"grnNumber" | "poValue">("grnNumber");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [reviewing, setReviewing] = useState<string | null>(null);

  const pageSize = 10;

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      search,
      page: String(page),
      pageSize: String(pageSize),
    });
    const res = await apiGet<{
      rows: GrnRow[];
      total: number;
      kpis: GrnKpis;
    }>(`/api/purchase/grn-match?${params}`);

    if (res.data?.rows?.length) {
      setRows(res.data.rows);
      setTotal(res.data.total);
      if (res.data.kpis) {
        setKpis({
          ...res.data.kpis,
          matchedValue: DEMO_KPIS.matchedValue,
        });
      }
    }
  }, [search, page]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filtered = useMemo(() => {
    let list = [...rows];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.grnNumber.toLowerCase().includes(q) ||
          r.purchaseOrder.poNumber.toLowerCase().includes(q) ||
          r.principal.name.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      const av = sortKey === "grnNumber" ? a.grnNumber : a.purchaseOrder.totalValue;
      const bv = sortKey === "grnNumber" ? b.grnNumber : b.purchaseOrder.totalValue;
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [rows, search, sortKey, sortDir]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const displayTotal = rows === DEMO_ROWS ? filtered.length : total;

  async function handleReview(grnId: string) {
    setReviewing(grnId);
    const res = await apiSend("/api/purchase/grn-match", "POST", { grnId });
    setReviewing(null);
    setToast(
      res.error
        ? `API: ${res.error} (demo review recorded)`
        : res.message ?? "GRN reviewed"
    );
    load().catch(() => undefined);
    setTimeout(() => setToast(null), 3000);
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-[family-name:var(--font-display)] font-bold text-[22px] text-[var(--text)]">
          GRN Matching
        </h2>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Three-way match: Purchase Order vs Goods Received vs Supplier Invoice
        </p>
      </div>

      <div className="mb-5 flex items-center gap-3 px-4 py-3 rounded-lg bg-[var(--warning-subtle)] border border-[var(--warning)] text-[var(--warning)] text-sm">
        <AlertTriangle className="w-[18px] h-[18px] shrink-0" />
        3 GRNs have quantity or price variances against their linked PO — review before
        approving.
      </div>

      {toast && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-[var(--success-subtle)] text-[var(--success)] text-sm">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-6">
        <KpiCard
          icon={<CheckCircle className="w-5 h-5 text-[var(--success)]" />}
          iconBg="bg-[var(--success-subtle)]"
          value={kpis.matchedCount}
          label="Matched This Month"
        />
        <KpiCard
          icon={<AlertTriangle className="w-5 h-5 text-[var(--warning)]" />}
          iconBg="bg-[var(--warning-subtle)]"
          value={kpis.varianceCount}
          label="Variance — Needs Review"
          accent="border-l-4 border-l-[var(--warning)]"
        />
        <KpiCard
          icon={<DollarSign className="w-5 h-5 text-[var(--primary)]" />}
          iconBg="bg-[var(--primary-subtle)]"
          value={formatPkrCompact(kpis.matchedValue ?? DEMO_KPIS.matchedValue!)}
          label="Total Matched Value"
        />
      </div>

      <Card className="mb-5">
        <CardHeader
          title="GRN-2026-0845 — Variance Detected"
          subtitle="Linked to PO-2026-0305 · Engro Foods · Supplier Invoice SI-ENG-9920"
          action={<Badge tone="warning">Price Variance</Badge>}
        />
        <CardBody>
          <Table>
            <THead>
              <Th>SKU</Th>
              <Th align="right">PO Qty</Th>
              <Th align="right">GRN Qty</Th>
              <Th align="right">PO Price</Th>
              <Th align="right">Invoice Price</Th>
              <Th>Variance</Th>
            </THead>
            <tbody>
              {VARIANCE_LINES.map((line) => (
                <tr key={line.sku}>
                  <Td>{line.sku}</Td>
                  <Td align="right" mono>
                    {line.poQty}
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={
                      line.grnQty !== line.poQty
                        ? "font-semibold text-[var(--warning)]"
                        : undefined
                    }
                  >
                    {line.grnQty}
                  </Td>
                  <Td align="right" mono>
                    {formatPkr(line.poPrice)}
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={
                      line.invoicePrice !== line.poPrice
                        ? "font-semibold text-[var(--danger)]"
                        : undefined
                    }
                  >
                    {formatPkr(line.invoicePrice)}
                  </Td>
                  <Td>
                    <Badge tone={line.tone}>{line.variance}</Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="mt-5 pt-5 border-t border-[var(--border)] flex justify-end gap-2">
            <Button variant="danger">Raise Dispute</Button>
            <Button
              variant="success"
              onClick={() => handleReview("g1")}
              disabled={reviewing === "g1"}
            >
              Approve with Variance
            </Button>
          </div>
        </CardBody>
      </Card>

      <DataTable>
        <CardHeader title="All GRN Matches" />
        <DataTableToolbar
          search={search}
          onSearch={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search GRN, PO, supplier…"
        />
        <Table>
          <THead>
            <Th
              sortable
              sorted={sortKey === "grnNumber" ? sortDir : false}
              onSort={() => {
                if (sortKey === "grnNumber") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("grnNumber");
                  setSortDir("desc");
                }
              }}
            >
              GRN No.
            </Th>
            <Th>PO No.</Th>
            <Th>Supplier</Th>
            <Th
              align="right"
              sortable
              sorted={sortKey === "poValue" ? sortDir : false}
              onSort={() => {
                if (sortKey === "poValue") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("poValue");
                  setSortDir("desc");
                }
              }}
            >
              PO Value
            </Th>
            <Th align="right">GRN Value</Th>
            <Th>Match Status</Th>
            <Th>Actions</Th>
          </THead>
          <tbody>
            {pageRows.map((row) => {
              const status = matchStatus(row);
              const isVariance = status === "VARIANCE";
              const grnVal = row.totalValue ?? row.purchaseOrder.totalValue;
              return (
                <tr
                  key={row.id}
                  className={isVariance ? "bg-[var(--warning-subtle)]" : undefined}
                >
                  <Td mono>{row.grnNumber}</Td>
                  <Td mono>{row.purchaseOrder.poNumber}</Td>
                  <Td>{row.principal.name}</Td>
                  <Td align="right" mono>
                    {formatPkr(row.purchaseOrder.totalValue)}
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={grnVal !== row.purchaseOrder.totalValue ? "text-[var(--warning)]" : undefined}
                  >
                    {formatPkr(grnVal)}
                  </Td>
                  <Td>
                    <Badge tone={isVariance ? "warning" : "success"}>
                      {isVariance ? "Variance" : "Matched"}
                    </Badge>
                  </Td>
                  <Td>
                    {isVariance ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReview(row.id)}
                        disabled={reviewing === row.id}
                      >
                        Review
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    )}
                  </Td>
                </tr>
              );
            })}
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
