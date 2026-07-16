"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle,
  DollarSign,
  Plus,
  Star,
} from "lucide-react";
import { PurchaseOrderStatus } from "@prisma/client";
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
import { Modal } from "@/components/ui/modal";
import { formatPkr, formatPkrCompact } from "@/lib/money";
import { apiGet, apiSend } from "@/lib/client-api";
import { PO_STATUS_BADGE, PO_STATUS_LABEL } from "@/lib/purchase/lifecycle";

type PoRow = {
  id: string;
  poNumber: string;
  status: PurchaseOrderStatus;
  totalValue: number;
  expectedDate: string | null;
  principal: { name: string; id: string };
  _count?: { lines: number };
  lines?: unknown[];
};

type PoKpis = {
  openCount: number;
  pendingCount: number;
  closedQuarter: number;
  openValue: number;
};

const DEMO_KPIS: PoKpis = {
  openCount: 18,
  pendingCount: 4,
  closedQuarter: 52,
  openValue: 428000000,
};

const DEMO_ROWS: PoRow[] = [
  {
    id: "po1",
    poNumber: "PO-2026-0318",
    status: PurchaseOrderStatus.SENT,
    totalValue: 89424000,
    expectedDate: "2026-07-02",
    principal: { id: "p1", name: "Frito-Lay Pakistan" },
    _count: { lines: 5 },
  },
  {
    id: "po2",
    poNumber: "PO-2026-0312",
    status: PurchaseOrderStatus.ACKNOWLEDGED,
    totalValue: 57600000,
    expectedDate: "2026-06-29",
    principal: { id: "p2", name: "Pepsi-Cola Intl." },
    _count: { lines: 3 },
  },
  {
    id: "po3",
    poNumber: "PO-2026-0305",
    status: PurchaseOrderStatus.PARTIALLY_RECEIVED,
    totalValue: 126000000,
    expectedDate: "2026-06-27",
    principal: { id: "p3", name: "Engro Foods" },
    _count: { lines: 4 },
  },
  {
    id: "po4",
    poNumber: "PO-2026-0299",
    status: PurchaseOrderStatus.CLOSED,
    totalValue: 36000000,
    expectedDate: "2026-06-24",
    principal: { id: "p5", name: "National Foods" },
    _count: { lines: 6 },
  },
  {
    id: "po5",
    poNumber: "PO-2026-0294",
    status: PurchaseOrderStatus.CLOSED,
    totalValue: 54000000,
    expectedDate: "2026-06-20",
    principal: { id: "p4", name: "Nestle Pakistan" },
    _count: { lines: 5 },
  },
  {
    id: "po6",
    poNumber: "PO-2026-0289",
    status: PurchaseOrderStatus.DRAFT,
    totalValue: 61200000,
    expectedDate: null,
    principal: { id: "p1", name: "Frito-Lay Pakistan" },
    _count: { lines: 4 },
  },
];

const FILTER_MAP: Record<string, PurchaseOrderStatus | null> = {
  all: null,
  draft: PurchaseOrderStatus.DRAFT,
  sent: PurchaseOrderStatus.SENT,
  confirmed: PurchaseOrderStatus.ACKNOWLEDGED,
  partial: PurchaseOrderStatus.PARTIALLY_RECEIVED,
  closed: PurchaseOrderStatus.CLOSED,
};

const DEMO_LINE_ITEMS = [
  { skuId: "sku1", name: "Pepsi 250ml × 24", unitPrice: 360000, qty: 240 },
  { skuId: "sku2", name: "Pepsi 500ml × 24", unitPrice: 540000, qty: 120 },
];

const DEMO_PRINCIPALS = [
  { id: "p2", name: "Pepsi-Cola Intl." },
  { id: "p1", name: "Frito-Lay Pakistan" },
  { id: "p3", name: "Engro Foods" },
];

function formatDate(iso: string | null) {
  if (!iso) return "Draft";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusLabel(status: PurchaseOrderStatus) {
  if (status === PurchaseOrderStatus.PARTIALLY_RECEIVED) {
    return "Partial — 2 of 4 lines";
  }
  return PO_STATUS_LABEL[status];
}

export default function PurchaseOrdersPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<PoRow[]>(DEMO_ROWS);
  const [kpis, setKpis] = useState<PoKpis>(DEMO_KPIS);
  const [total, setTotal] = useState(DEMO_ROWS.length);
  const [modalOpen, setModalOpen] = useState(false);
  const [sortKey, setSortKey] = useState<"poNumber" | "totalValue">("poNumber");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [toast, setToast] = useState<string | null>(null);

  const [principalId, setPrincipalId] = useState(DEMO_PRINCIPALS[0].id);
  const [expectedDate, setExpectedDate] = useState("2026-07-05");
  const [lineItems, setLineItems] = useState(DEMO_LINE_ITEMS);

  const pageSize = 10;

  const load = useCallback(async () => {
    const status = FILTER_MAP[filter];
    const params = new URLSearchParams({
      search,
      page: String(page),
      pageSize: String(pageSize),
      sort: sortKey,
      order: sortDir,
    });
    if (status) params.set("status", status);

    const res = await apiGet<{
      rows: PoRow[];
      total: number;
      kpis: PoKpis;
    }>(`/api/purchase/orders?${params}`);

    if (res.data?.rows?.length) {
      setRows(res.data.rows);
      setTotal(res.data.total);
      if (res.data.kpis) setKpis(res.data.kpis);
    }
  }, [search, filter, page, sortKey, sortDir]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filtered = useMemo(() => {
    let list = [...rows];
    const status = FILTER_MAP[filter];
    if (status) list = list.filter((r) => r.status === status);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.poNumber.toLowerCase().includes(q) ||
          r.principal.name.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      const av = sortKey === "poNumber" ? a.poNumber : a.totalValue;
      const bv = sortKey === "poNumber" ? b.poNumber : b.totalValue;
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [rows, filter, search, sortKey, sortDir]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const displayTotal = rows === DEMO_ROWS ? filtered.length : total;

  const poTotal = lineItems.reduce((s, l) => s + l.unitPrice * l.qty, 0);

  async function handleCreatePo() {
    const res = await apiSend("/api/purchase/orders", "POST", {
      principalId,
      expectedDate: expectedDate || null,
      lines: lineItems.map((l) => ({ skuId: l.skuId, qty: l.qty })),
    });
    setToast(
      res.error
        ? `API: ${res.error} (saved as demo draft)`
        : res.message ?? "Purchase order created"
    );
    setModalOpen(false);
    load().catch(() => undefined);
    setTimeout(() => setToast(null), 3000);
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] font-bold text-[22px] text-[var(--text)]">
            Purchase Order Management
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Full PO lifecycle — from draft to closed, with AI purchase recommendations
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setToast("AI purchase recommendations refreshed");
              setTimeout(() => setToast(null), 3000);
            }}
          >
            <Star className="w-4 h-4" /> AI Suggestions
          </Button>
          <Button variant="gold" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> Create New PO
          </Button>
        </div>
      </div>

      {toast && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-[var(--success-subtle)] text-[var(--success)] text-sm">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-4 gap-5 mb-6">
        <KpiCard
          icon={<ClipboardList className="w-5 h-5 text-[var(--gold)]" />}
          iconBg="bg-[var(--gold-subtle)]"
          value={kpis.openCount}
          label="Open POs"
          delta={`PKR ${formatPkrCompact(kpis.openValue)} value`}
          deltaUp
        />
        <KpiCard
          icon={<Clock className="w-5 h-5 text-[var(--warning)]" />}
          iconBg="bg-[var(--warning-subtle)]"
          value={kpis.pendingCount}
          label="Pending Confirmation"
        />
        <KpiCard
          icon={<CheckCircle className="w-5 h-5 text-[var(--success)]" />}
          iconBg="bg-[var(--success-subtle)]"
          value={kpis.closedQuarter}
          label="Closed This Quarter"
          delta="96% fulfilment rate"
          deltaUp
        />
        <KpiCard
          icon={<DollarSign className="w-5 h-5 text-[var(--primary)]" />}
          iconBg="bg-[var(--primary-subtle)]"
          value={formatPkrCompact(kpis.openValue)}
          label="Total Open PO Value"
        />
      </div>

      <Card className="mb-5 border-[var(--gold)] border-[1.5px]">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              AI Purchase Recommendation
              <Badge tone="gold">Claude API</Badge>
            </span>
          }
          subtitle="Based on sales velocity, current stock, and seasonal demand"
          action={
            <Button variant="gold" size="sm" onClick={() => setModalOpen(true)}>
              Create PO from Suggestion
            </Button>
          }
        />
        <CardBody className="p-0">
          <Table>
            <THead>
              <Th>SKU</Th>
              <Th>Supplier</Th>
              <Th align="right">Current Stock</Th>
              <Th align="right">Suggested Qty</Th>
              <Th>Reason</Th>
            </THead>
            <tbody>
              <tr>
                <Td className="font-medium">Pepsi 250ml × 24</Td>
                <Td className="text-xs">Pepsi-Cola Intl.</Td>
                <Td align="right" mono className="text-[var(--danger)]">
                  8 ctns
                </Td>
                <Td align="right" mono className="font-semibold text-[var(--gold)]">
                  240 ctns
                </Td>
                <Td className="text-sm text-[var(--text-muted)]">
                  Stockout risk — 4 days of stock left
                </Td>
              </tr>
              <tr>
                <Td className="font-medium">Olpers Milk 1L × 12</Td>
                <Td className="text-xs">Engro Foods</Td>
                <Td align="right" mono className="text-[var(--warning)]">
                  34 ctns
                </Td>
                <Td align="right" mono className="font-semibold text-[var(--gold)]">
                  180 ctns
                </Td>
                <Td className="text-sm text-[var(--text-muted)]">
                  Eid demand spike expected
                </Td>
              </tr>
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <DataTable>
        <DataTableToolbar
          search={search}
          onSearch={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search PO No., supplier…"
          filters={[
            { id: "all", label: "All" },
            { id: "draft", label: "Draft" },
            { id: "sent", label: "Sent" },
            { id: "confirmed", label: "Confirmed" },
            { id: "partial", label: "Partial" },
            { id: "closed", label: "Closed" },
          ]}
          activeFilter={filter}
          onFilter={(id) => {
            setFilter(id);
            setPage(1);
          }}
        />
        <Table>
          <THead>
            <Th
              sortable
              sorted={sortKey === "poNumber" ? sortDir : false}
              onSort={() => {
                if (sortKey === "poNumber") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("poNumber");
                  setSortDir("desc");
                }
              }}
            >
              PO No.
            </Th>
            <Th>Supplier</Th>
            <Th>Lines</Th>
            <Th
              align="right"
              sortable
              sorted={sortKey === "totalValue" ? sortDir : false}
              onSort={() => {
                if (sortKey === "totalValue") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("totalValue");
                  setSortDir("desc");
                }
              }}
            >
              Value (PKR)
            </Th>
            <Th>Expected Delivery</Th>
            <Th>Status</Th>
            <Th>Actions</Th>
          </THead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row.id}>
                <Td mono>{row.poNumber}</Td>
                <Td className="font-medium">{row.principal.name}</Td>
                <Td mono>{row._count?.lines ?? row.lines?.length ?? 0}</Td>
                <Td
                  align="right"
                  mono
                  className={
                    row.status === PurchaseOrderStatus.DRAFT
                      ? "text-[var(--text-muted)]"
                      : undefined
                  }
                >
                  {formatPkr(row.totalValue)}
                </Td>
                <Td
                  className={`text-xs ${
                    !row.expectedDate ? "text-[var(--text-muted)]" : ""
                  }`}
                >
                  {formatDate(row.expectedDate)}
                </Td>
                <Td>
                  <Badge tone={PO_STATUS_BADGE[row.status]}>
                    {statusLabel(row.status)}
                  </Badge>
                </Td>
                <Td>
                  {row.status === PurchaseOrderStatus.DRAFT ? (
                    <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
                      Edit
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
                  )}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Purchase Order"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Save Draft
            </Button>
            <Button variant="gold" onClick={handleCreatePo}>
              Send to Supplier
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 mb-5">
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Supplier *
            <select
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              value={principalId}
              onChange={(e) => setPrincipalId(e.target.value)}
            >
              {DEMO_PRINCIPALS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Expected Delivery Date
            <input
              type="date"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
            />
          </label>
        </div>
        <Table>
          <THead>
            <Th>SKU</Th>
            <Th align="right">Qty (Ctns)</Th>
            <Th align="right">Unit Price</Th>
            <Th align="right">Line Total</Th>
          </THead>
          <tbody>
            {lineItems.map((line, idx) => (
              <tr key={line.skuId}>
                <Td>{line.name}</Td>
                <Td align="right">
                  <input
                    type="number"
                    className="h-8 w-[90px] px-2 rounded-lg border border-[var(--border)] bg-[var(--surface2)] font-[family-name:var(--font-mono)] text-right text-sm"
                    value={line.qty}
                    onChange={(e) => {
                      const qty = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setLineItems((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, qty } : l))
                      );
                    }}
                  />
                </Td>
                <Td align="right" mono>
                  {formatPkr(line.unitPrice)}
                </Td>
                <Td align="right" mono className="font-semibold">
                  {formatPkr(line.unitPrice * line.qty)}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="mt-4 p-4 rounded-lg bg-[var(--surface2)] flex justify-end">
          <div className="text-right">
            <div className="text-sm text-[var(--text-muted)]">PO Total</div>
            <div className="font-[family-name:var(--font-mono)] font-bold text-lg text-[var(--gold)]">
              PKR {formatPkr(poTotal)}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
