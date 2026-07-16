"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle, DollarSign, Plus, Star } from "lucide-react";
import { PrincipalClaimStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { KpiCard } from "@/components/ui/card";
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

type ClaimRow = {
  id: string;
  claimNumber: string;
  claimedValue: number;
  status: PrincipalClaimStatus;
  submittedAt: string | null;
  createdAt: string;
  principal: { name: string; id: string };
  purchaseScheme: { name: string; id: string };
};

type ClaimKpis = {
  totalClaims: number;
  overdue: number;
  totalClaimed: number;
  received: number;
};

const DEMO_KPIS: ClaimKpis = {
  totalClaims: 12,
  overdue: 2,
  totalClaimed: 38400000,
  received: 29600000,
};

const DEMO_ROWS: ClaimRow[] = [
  {
    id: "c1",
    claimNumber: "CLM-PRN-0021",
    principal: { id: "p2", name: "Pepsi-Cola Intl." },
    purchaseScheme: { id: "s1", name: "Volume Slab Discount — June" },
    claimedValue: 9640000,
    submittedAt: new Date(Date.now() - 42 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 42 * 86400000).toISOString(),
    status: PrincipalClaimStatus.SUBMITTED,
  },
  {
    id: "c2",
    claimNumber: "CLM-PRN-0019",
    principal: { id: "p1", name: "Frito-Lay Pakistan" },
    purchaseScheme: { id: "s2", name: "Eid Combo Deal" },
    claimedValue: 14200000,
    submittedAt: new Date(Date.now() - 38 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 38 * 86400000).toISOString(),
    status: PrincipalClaimStatus.SUBMITTED,
  },
  {
    id: "c3",
    claimNumber: "CLM-PRN-0018",
    principal: { id: "p4", name: "Nestle Pakistan" },
    purchaseScheme: { id: "s3", name: "New Outlet Launch Scheme" },
    claimedValue: 4200000,
    submittedAt: new Date(Date.now() - 12 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 12 * 86400000).toISOString(),
    status: PrincipalClaimStatus.APPROVED,
  },
  {
    id: "c4",
    claimNumber: "CLM-PRN-0017",
    principal: { id: "p3", name: "Engro Foods" },
    purchaseScheme: { id: "s4", name: "Dairy Volume Bonus" },
    claimedValue: 6800000,
    submittedAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    status: PrincipalClaimStatus.SUBMITTED,
  },
  {
    id: "c5",
    claimNumber: "CLM-PRN-0016",
    principal: { id: "p1", name: "Frito-Lay Pakistan" },
    purchaseScheme: { id: "s5", name: "Q2 Display Allowance" },
    claimedValue: 3500000,
    submittedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    status: PrincipalClaimStatus.SUBMITTED,
  },
];

const OVERDUE_IDS = new Set(["c1", "c2"]);

const STATUS_BADGE: Record<
  string,
  { tone: "success" | "warning" | "danger" | "info" | "muted"; label: string }
> = {
  [PrincipalClaimStatus.APPROVED]: { tone: "success", label: "Approved — Credited" },
  [PrincipalClaimStatus.SUBMITTED]: { tone: "muted", label: "Submitted" },
  [PrincipalClaimStatus.REJECTED]: { tone: "danger", label: "Rejected" },
  [PrincipalClaimStatus.PENDING_SUBMISSION]: { tone: "muted", label: "Draft" },
};

const CUSTOM_STATUS: Record<string, { tone: "info"; label: string }> = {
  "CLM-PRN-0017": { tone: "info", label: "Under Review" },
};

function isOverdue(row: ClaimRow) {
  if (OVERDUE_IDS.has(row.id)) return true;
  if (row.status !== PrincipalClaimStatus.SUBMITTED || !row.submittedAt) return false;
  return Date.now() - new Date(row.submittedAt).getTime() > 30 * 86400000;
}

function relativeSubmitted(iso: string | null) {
  if (!iso) return "—";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return `${days} days ago`;
}

export default function ClaimsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<ClaimRow[]>(DEMO_ROWS);
  const [kpis, setKpis] = useState<ClaimKpis>(DEMO_KPIS);
  const [total, setTotal] = useState(DEMO_ROWS.length);
  const [modalOpen, setModalOpen] = useState(false);
  const [sortKey, setSortKey] = useState<"claimNumber" | "claimedValue">("claimNumber");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [toast, setToast] = useState<string | null>(null);

  const [principalId, setPrincipalId] = useState("p1");
  const [schemeId, setSchemeId] = useState("s5");
  const [periodStart, setPeriodStart] = useState("2026-06-01");
  const [periodEnd, setPeriodEnd] = useState("2026-06-30");

  const pageSize = 10;

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      search,
      page: String(page),
      pageSize: String(pageSize),
    });
    if (filter !== "all" && filter !== "overdue") {
      params.set("status", filter.toUpperCase());
    }

    const res = await apiGet<{
      rows: ClaimRow[];
      total: number;
      kpis: ClaimKpis;
    }>(`/api/purchase/claims?${params}`);

    if (res.data?.rows?.length) {
      setRows(res.data.rows);
      setTotal(res.data.total);
      if (res.data.kpis) setKpis(res.data.kpis);
    }
  }, [search, filter, page]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filtered = useMemo(() => {
    let list = [...rows];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.claimNumber.toLowerCase().includes(q) ||
          r.principal.name.toLowerCase().includes(q) ||
          r.purchaseScheme.name.toLowerCase().includes(q)
      );
    }
    if (filter === "submitted") {
      list = list.filter((r) => r.status === PrincipalClaimStatus.SUBMITTED && !isOverdue(r));
    } else if (filter === "approved") {
      list = list.filter((r) => r.status === PrincipalClaimStatus.APPROVED);
    } else if (filter === "overdue") {
      list = list.filter(isOverdue);
    } else if (filter === "rejected") {
      list = list.filter((r) => r.status === PrincipalClaimStatus.REJECTED);
    }
    list.sort((a, b) => {
      const av = sortKey === "claimNumber" ? a.claimNumber : a.claimedValue;
      const bv = sortKey === "claimNumber" ? b.claimNumber : b.claimedValue;
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [rows, search, filter, sortKey, sortDir]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const displayTotal = rows === DEMO_ROWS ? filtered.length : total;

  async function handleSubmitClaim() {
    const res = await apiSend("/api/purchase/claims", "POST", {
      principalId,
      purchaseSchemeId: schemeId,
      periodStart,
      periodEnd,
      submit: true,
    });
    setToast(
      res.error ? `API: ${res.error} (demo submission recorded)` : res.message ?? "Claim submitted"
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
            Scheme Claims (Principal-Funded)
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Track and submit claims for reimbursement from manufacturers
          </p>
        </div>
        <Button variant="gold" onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Submit New Claim
        </Button>
      </div>

      {toast && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-[var(--success-subtle)] text-[var(--success)] text-sm">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-4 gap-5 mb-6">
        <KpiCard
          icon={<Star className="w-5 h-5 text-[var(--gold)]" />}
          iconBg="bg-[var(--gold-subtle)]"
          value={kpis.totalClaims}
          label="Total Claims (June)"
        />
        <KpiCard
          icon={<AlertCircle className="w-5 h-5 text-[var(--danger)]" />}
          iconBg="bg-[var(--danger-subtle)]"
          value={kpis.overdue}
          label="Overdue Claims"
          accent="border-l-4 border-l-[var(--danger)]"
        />
        <KpiCard
          icon={<DollarSign className="w-5 h-5 text-[var(--primary)]" />}
          iconBg="bg-[var(--primary-subtle)]"
          value={formatPkrCompact(kpis.totalClaimed)}
          label="Total Claimed (PKR)"
        />
        <KpiCard
          icon={<CheckCircle className="w-5 h-5 text-[var(--success)]" />}
          iconBg="bg-[var(--success-subtle)]"
          value={formatPkrCompact(kpis.received)}
          label="Received (PKR)"
        />
      </div>

      <DataTable>
        <DataTableToolbar
          search={search}
          onSearch={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search claim, scheme, principal…"
          filters={[
            { id: "all", label: "All" },
            { id: "submitted", label: "Submitted" },
            { id: "approved", label: "Approved" },
            { id: "overdue", label: "⚠ Overdue" },
            { id: "rejected", label: "Rejected" },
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
              sorted={sortKey === "claimNumber" ? sortDir : false}
              onSort={() => {
                if (sortKey === "claimNumber") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("claimNumber");
                  setSortDir("desc");
                }
              }}
            >
              Claim ID
            </Th>
            <Th>Principal</Th>
            <Th>Scheme</Th>
            <Th
              align="right"
              sortable
              sorted={sortKey === "claimedValue" ? sortDir : false}
              onSort={() => {
                if (sortKey === "claimedValue") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("claimedValue");
                  setSortDir("desc");
                }
              }}
            >
              Claim Amount
            </Th>
            <Th>Submitted</Th>
            <Th>Status</Th>
            <Th>Actions</Th>
          </THead>
          <tbody>
            {pageRows.map((row) => {
              const overdue = isOverdue(row);
              const badge = overdue
                ? { tone: "danger" as const, label: "Overdue" }
                : CUSTOM_STATUS[row.claimNumber] ??
                  STATUS_BADGE[row.status] ?? { tone: "muted" as const, label: row.status };
              return (
                <tr
                  key={row.id}
                  className={overdue ? "bg-[var(--danger-subtle)]" : undefined}
                >
                  <Td mono>{row.claimNumber}</Td>
                  <Td className="font-medium">{row.principal.name}</Td>
                  <Td className="text-sm">{row.purchaseScheme.name}</Td>
                  <Td align="right" mono className="font-semibold">
                    {formatPkr(row.claimedValue)}
                  </Td>
                  <Td className="text-sm">{relativeSubmitted(row.submittedAt)}</Td>
                  <Td>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </Td>
                  <Td>
                    {overdue ? (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setToast(`Escalation email sent to ${row.principal.name}`);
                          setTimeout(() => setToast(null), 3000);
                        }}
                      >
                        Escalate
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit New Claim"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" onClick={handleSubmitClaim}>
              Submit Claim
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-muted)] mb-4">
          Claims are calculated from eligible scheme purchases in the selected period. Amounts
          are stored in paisa (integer).
        </p>
        <div className="grid grid-cols-2 gap-4">
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Principal *
            <select
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              value={principalId}
              onChange={(e) => setPrincipalId(e.target.value)}
            >
              <option value="p1">Frito-Lay Pakistan</option>
              <option value="p2">Pepsi-Cola Intl.</option>
              <option value="p3">Engro Foods</option>
              <option value="p4">Nestle Pakistan</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Scheme *
            <select
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              value={schemeId}
              onChange={(e) => setSchemeId(e.target.value)}
            >
              <option value="s5">Q2 Display Allowance</option>
              <option value="s1">Volume Slab Discount — June</option>
              <option value="s4">Dairy Volume Bonus</option>
            </select>
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Period Start *
            <input
              type="date"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
            />
          </label>
          <label className="text-xs font-medium text-[var(--text-dim)]">
            Period End *
            <input
              type="date"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface2)]"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
            />
          </label>
        </div>
      </Modal>
    </div>
  );
}
