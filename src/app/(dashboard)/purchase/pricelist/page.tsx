"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Star, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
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
import { formatPkr } from "@/lib/money";
import { apiGet, apiSend } from "@/lib/client-api";

type PrincipalSummary = {
  principalId: string;
  name: string;
  activeVersion: number;
  skuCount: number;
  lastUpdated: string | null;
  expiringSoon: boolean;
  nextReview: string | null;
};

type PriceRow = {
  id: string;
  unitPrice: number;
  version: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  expiringSoon: boolean;
  sku: { name: string };
  principal: { name: string; id: string };
};

const DEMO_SUMMARIES: PrincipalSummary[] = [
  {
    principalId: "p1",
    name: "Frito-Lay Pakistan",
    activeVersion: 8,
    skuCount: 42,
    lastUpdated: "2026-06-15",
    expiringSoon: false,
    nextReview: "2026-09-15",
  },
  {
    principalId: "p2",
    name: "Pepsi-Cola Intl.",
    activeVersion: 5,
    skuCount: 18,
    lastUpdated: "2026-05-01",
    expiringSoon: false,
    nextReview: "2026-08-01",
  },
  {
    principalId: "p3",
    name: "Engro Foods",
    activeVersion: 11,
    skuCount: 26,
    lastUpdated: "2026-06-10",
    expiringSoon: true,
    nextReview: "2026-07-05",
  },
  {
    principalId: "p4",
    name: "Nestle Pakistan",
    activeVersion: 9,
    skuCount: 34,
    lastUpdated: "2026-05-22",
    expiringSoon: false,
    nextReview: "2026-08-22",
  },
];

const DEMO_LINES = [
  { sku: "Lays Classic 15g × 24", prev: 372000, curr: 384000, change: 3.2, date: "15 Jun 2026" },
  { sku: "Lays Masala 15g × 24", prev: 372000, curr: 384000, change: 3.2, date: "15 Jun 2026" },
  { sku: "Cheetos Crunchy 18g × 24", prev: 480000, curr: 480000, change: 0, date: "15 Jun 2026" },
  { sku: "Kurkure Masala Munch × 24", prev: 315000, curr: 300000, change: -4.8, date: "15 Jun 2026" },
];

export default function PriceListPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [summaries, setSummaries] = useState<PrincipalSummary[]>(DEMO_SUMMARIES);
  const [modalOpen, setModalOpen] = useState(false);
  const [sortKey, setSortKey] = useState<"name" | "version">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiGet<{ summaries: PrincipalSummary[]; rows: PriceRow[] }>(
      `/api/purchase/pricelist?search=${encodeURIComponent(search)}&page=${page}`
    );
    if (res.data?.summaries?.length) setSummaries(res.data.summaries);
  }, [search, page]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filtered = useMemo(() => {
    let rows = summaries.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase())
    );
    if (filter === "updated") {
      rows = rows.filter((s) => {
        if (!s.lastUpdated) return false;
        const d = new Date(s.lastUpdated);
        return Date.now() - d.getTime() < 45 * 24 * 60 * 60 * 1000;
      });
    }
    rows = [...rows].sort((a, b) => {
      const av = sortKey === "name" ? a.name : a.activeVersion;
      const bv = sortKey === "name" ? b.name : b.activeVersion;
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return rows;
  }, [summaries, search, filter, sortKey, sortDir]);

  const pageSize = 10;
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function handleCreateDemo() {
    const res = await apiSend("/api/purchase/pricelist", "POST", {
      principalId: "demo",
      skuId: "demo",
      unitPrice: 384000,
      tier: "A",
      effectiveFrom: new Date().toISOString(),
    });
    setToast(res.error ? `API: ${res.error} (UI demo mode)` : res.message);
    setModalOpen(false);
    setTimeout(() => setToast(null), 3000);
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] font-bold text-[22px] text-[var(--text)]">
            Price List Management
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Maintain versioned price lists per supplier — track historical changes
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary">
            <Upload className="w-4 h-4" /> Import Price List
          </Button>
          <Button variant="gold" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> New Price List Version
          </Button>
        </div>
      </div>

      {toast && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-[var(--success-subtle)] text-[var(--success)] text-sm">
          {toast}
        </div>
      )}

      <Card className="mb-5">
        <CardHeader
          title="Frito-Lay Pakistan — Price List"
          subtitle="Select a version to view rates as of that date"
          action={
            <div className="flex gap-2">
              <span className="h-7 px-3 rounded-full text-xs font-semibold bg-[var(--gold)] text-white flex items-center">
                v8 — Effective 15 Jun 2026
              </span>
              <span className="h-7 px-3 rounded-full text-xs font-medium border border-[var(--border)] text-[var(--text-muted)] flex items-center">
                v7 — 1 May 2026
              </span>
              <span className="h-7 px-3 rounded-full text-xs font-medium border border-[var(--border)] text-[var(--text-muted)] flex items-center">
                v6 — 15 Mar 2026
              </span>
            </div>
          }
        />
        <CardBody>
          <Table>
            <THead>
              <Th>SKU</Th>
              <Th align="right">Previous Price</Th>
              <Th align="right">Current Price</Th>
              <Th>Change</Th>
              <Th>Effective Date</Th>
            </THead>
            <tbody>
              {DEMO_LINES.map((row) => (
                <tr key={row.sku}>
                  <Td className="font-medium">{row.sku}</Td>
                  <Td align="right" mono className="text-[var(--text-muted)]">
                    {formatPkr(row.prev)}
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={
                      row.change < 0
                        ? "font-semibold text-[var(--success)]"
                        : "font-semibold"
                    }
                  >
                    {formatPkr(row.curr)}
                  </Td>
                  <Td>
                    {row.change === 0 ? (
                      <Badge tone="muted">No Change</Badge>
                    ) : row.change > 0 ? (
                      <Badge tone="danger">+{row.change}%</Badge>
                    ) : (
                      <Badge tone="success">{row.change}%</Badge>
                    )}
                  </Td>
                  <Td className="text-xs">{row.date}</Td>
                </tr>
              ))}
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
          searchPlaceholder="Search supplier…"
          filters={[
            { id: "all", label: "All Suppliers" },
            { id: "updated", label: "Recently Updated" },
          ]}
          activeFilter={filter}
          onFilter={setFilter}
        />
        <Table>
          <THead>
            <Th
              sortable
              sorted={sortKey === "name" ? sortDir : false}
              onSort={() => {
                if (sortKey === "name") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("name");
                  setSortDir("asc");
                }
              }}
            >
              Supplier
            </Th>
            <Th
              sortable
              sorted={sortKey === "version" ? sortDir : false}
              onSort={() => {
                if (sortKey === "version") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("version");
                  setSortDir("desc");
                }
              }}
            >
              Active Version
            </Th>
            <Th align="right">SKUs Listed</Th>
            <Th>Last Updated</Th>
            <Th>Next Review</Th>
            <Th>Actions</Th>
          </THead>
          <tbody>
            {pageRows.map((s) => (
              <tr key={s.principalId}>
                <Td className="font-medium">{s.name}</Td>
                <Td mono>v{s.activeVersion}</Td>
                <Td align="right" mono>
                  {s.skuCount}
                </Td>
                <Td className="text-xs">
                  {s.lastUpdated
                    ? new Date(s.lastUpdated).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "—"}
                </Td>
                <Td
                  className={
                    s.expiringSoon
                      ? "text-xs text-[var(--warning)] font-semibold"
                      : "text-xs"
                  }
                >
                  {s.nextReview
                    ? `${new Date(s.nextReview).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}${s.expiringSoon ? " — Due Soon" : ""}`
                    : "—"}
                  {s.expiringSoon && (
                    <span className="ml-2">
                      <Badge tone="warning">Expiring</Badge>
                    </span>
                  )}
                </Td>
                <Td>
                  <Button variant="ghost" size="sm" onClick={() => setModalOpen(true)}>
                    Manage
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Pagination
          page={page}
          pageSize={pageSize}
          total={filtered.length}
          onPage={setPage}
        />
      </DataTable>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Price List Version"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" onClick={handleCreateDemo}>
              <Star className="w-4 h-4" /> Save Version
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-muted)] mb-4">
          Prices are stored in paisa (integer). Active entries auto-apply when creating POs —
          never type a manual price on the PO.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Unit Price (PKR)
            <input
              type="number"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              defaultValue={3840}
            />
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Tier
            <select className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]">
              <option>A</option>
              <option>B</option>
              <option>C</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Effective From
            <input
              type="date"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              defaultValue="2026-06-15"
            />
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Effective To
            <input
              type="date"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
            />
          </label>
        </div>
      </Modal>
    </div>
  );
}
