"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

type Scorecard = {
  principalId: string;
  name: string;
  period: string;
  poCount: number;
  onTimePct: number;
  avgVariancePct: number;
  damageRatePct: number;
  avgClaimSettlementDays: number;
  score: number;
  rating: string;
};

const DEMO_SCORECARDS: Scorecard[] = [
  {
    principalId: "p1",
    name: "Frito-Lay Pakistan",
    period: "2026-07",
    poCount: 24,
    onTimePct: 96,
    avgVariancePct: 2,
    damageRatePct: 0.5,
    avgClaimSettlementDays: 12,
    score: 93,
    rating: "A+",
  },
  {
    principalId: "p3",
    name: "Engro Foods",
    period: "2026-07",
    poCount: 16,
    onTimePct: 78,
    avgVariancePct: 12,
    damageRatePct: 2.1,
    avgClaimSettlementDays: 18,
    score: 72,
    rating: "B",
  },
  {
    principalId: "p2",
    name: "Pepsi-Cola Intl.",
    period: "2026-07",
    poCount: 18,
    onTimePct: 91,
    avgVariancePct: 6,
    damageRatePct: 0.8,
    avgClaimSettlementDays: 14,
    score: 87,
    rating: "A",
  },
  {
    principalId: "p4",
    name: "Nestle Pakistan",
    period: "2026-07",
    poCount: 14,
    onTimePct: 84,
    avgVariancePct: 5,
    damageRatePct: 1.2,
    avgClaimSettlementDays: 15,
    score: 82,
    rating: "A",
  },
  {
    principalId: "p5",
    name: "National Foods",
    period: "2026-07",
    poCount: 9,
    onTimePct: 61,
    avgVariancePct: 18,
    damageRatePct: 3.5,
    avgClaimSettlementDays: 28,
    score: 58,
    rating: "C",
  },
];

const EXTRA_TABLE: Record<
  string,
  { leadTime: string; priceChanges: number; underReview?: boolean }
> = {
  "Frito-Lay Pakistan": { leadTime: "3.2 days", priceChanges: 2 },
  "Pepsi-Cola Intl.": { leadTime: "2.8 days", priceChanges: 1 },
  "Engro Foods": { leadTime: "5.1 days", priceChanges: 5 },
  "Nestle Pakistan": { leadTime: "4.0 days", priceChanges: 2 },
  "National Foods": { leadTime: "7.4 days", priceChanges: 4, underReview: true },
};

function ratingTone(rating: string): "success" | "warning" | "danger" {
  if (rating.startsWith("A")) return "success";
  if (rating.startsWith("B")) return "warning";
  return "danger";
}

function ScoreRing({
  score,
  color,
}: {
  score: number;
  color: string;
}) {
  const circumference = 163;
  const dash = Math.round((score / 100) * circumference);
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" className="shrink-0">
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--surface3)" strokeWidth="8" />
      <circle
        cx="32"
        cy="32"
        r="26"
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeDasharray={`${dash} ${circumference}`}
        strokeDashoffset="0"
        transform="rotate(-90 32 32)"
        strokeLinecap="round"
      />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        className="font-[family-name:var(--font-display)] font-extrabold text-base fill-[var(--text)]"
      >
        {score}
      </text>
    </svg>
  );
}

function metricColor(pct: number, invert = false) {
  const good = invert ? pct <= 60 : pct >= 85;
  const mid = invert ? pct <= 75 : pct >= 70;
  if (good) return "var(--success)";
  if (mid) return "var(--warning)";
  return "var(--danger)";
}

export default function SuppliersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [scorecards, setScorecards] = useState<Scorecard[]>(DEMO_SCORECARDS);
  const [sortKey, setSortKey] = useState<"name" | "onTimePct" | "score">("score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const pageSize = 10;
  const period = "2026-07";

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/purchase/suppliers/scorecard?period=${period}`,
      {
        headers: {
          "x-tenant-id": "tenant_demo",
          "x-user-id": "user_demo",
          "x-role": "PURCHASE_MGR",
        },
        cache: "no-store",
      }
    );
    const json = await res.json();
    if (json.data?.scorecards?.length) {
      setScorecards(json.data.scorecards);
    }
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const topThree = useMemo(
    () => [...scorecards].sort((a, b) => b.score - a.score).slice(0, 3),
    [scorecards]
  );

  const filtered = useMemo(() => {
    let list = [...scorecards];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((s) => s.name.toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [scorecards, search, sortKey, sortDir]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const accuracyPct = (s: Scorecard) => Math.max(0, 100 - s.avgVariancePct);
  const priceStability = (s: Scorecard) =>
    Math.max(0, Math.round(100 - s.avgVariancePct * 4));

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-[family-name:var(--font-display)] font-bold text-[22px] text-[var(--text)]">
          Supplier Performance
        </h2>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Scorecards across delivery reliability, price stability, and order accuracy
        </p>
      </div>

      <div className="grid grid-cols-3 gap-5 mb-6">
        {topThree.map((s) => {
          const ringColor = metricColor(s.score);
          return (
            <Card key={s.principalId}>
              <CardBody>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-bold text-lg">{s.name}</span>
                  <Badge tone={ratingTone(s.rating)}>{s.rating} Rated</Badge>
                </div>
                <div className="flex items-center gap-4">
                  <ScoreRing score={s.score} color={ringColor} />
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--text-muted)]">On-Time Delivery</span>
                      <span className="font-[family-name:var(--font-mono)] font-semibold">
                        {s.onTimePct}%
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--text-muted)]">Order Accuracy</span>
                      <span className="font-[family-name:var(--font-mono)] font-semibold">
                        {accuracyPct(s)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[var(--text-muted)]">Price Stability</span>
                      <span
                        className="font-[family-name:var(--font-mono)] font-semibold"
                        style={{ color: metricColor(priceStability(s)) }}
                      >
                        {priceStability(s)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card className="mb-5">
        <CardHeader title="Delivery Reliability — Last 6 Cycles" />
        <CardBody className="space-y-4">
          {[...scorecards]
            .sort((a, b) => b.onTimePct - a.onTimePct)
            .map((s) => (
              <div key={s.principalId} className="flex items-center gap-4">
                <div className="w-[140px] text-sm font-medium shrink-0">{s.name}</div>
                <div className="flex-1 h-2 rounded-full bg-[var(--surface3)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${s.onTimePct}%`,
                      background: metricColor(s.onTimePct),
                    }}
                  />
                </div>
                <div
                  className="w-10 text-right font-[family-name:var(--font-mono)] text-sm font-semibold"
                  style={{ color: metricColor(s.onTimePct) }}
                >
                  {s.onTimePct}%
                </div>
              </div>
            ))}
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
            <Th align="right">POs (6mo)</Th>
            <Th
              align="right"
              sortable
              sorted={sortKey === "onTimePct" ? sortDir : false}
              onSort={() => {
                if (sortKey === "onTimePct") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("onTimePct");
                  setSortDir("desc");
                }
              }}
            >
              On-Time %
            </Th>
            <Th align="right">Avg. Lead Time</Th>
            <Th align="right">Price Changes</Th>
            <Th
              sortable
              sorted={sortKey === "score" ? sortDir : false}
              onSort={() => {
                if (sortKey === "score") setSortDir(sortDir === "asc" ? "desc" : "asc");
                else {
                  setSortKey("score");
                  setSortDir("desc");
                }
              }}
            >
              Overall Rating
            </Th>
          </THead>
          <tbody>
            {pageRows.map((s) => {
              const extra = EXTRA_TABLE[s.name] ?? {
                leadTime: `${s.avgClaimSettlementDays} days`,
                priceChanges: Math.round(s.avgVariancePct / 3),
              };
              const lowScore = s.onTimePct < 70;
              return (
                <tr
                  key={s.principalId}
                  className={lowScore ? "bg-[var(--danger-subtle)]" : undefined}
                >
                  <Td className="font-medium">{s.name}</Td>
                  <Td align="right" mono>
                    {s.poCount}
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={
                      s.onTimePct >= 85
                        ? "text-[var(--success)]"
                        : s.onTimePct >= 70
                          ? "text-[var(--warning)]"
                          : "text-[var(--danger)]"
                    }
                  >
                    {s.onTimePct}%
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={lowScore ? "text-[var(--danger)]" : undefined}
                  >
                    {extra.leadTime}
                  </Td>
                  <Td
                    align="right"
                    mono
                    className={extra.priceChanges >= 4 ? "text-[var(--danger)]" : undefined}
                  >
                    {extra.priceChanges}
                  </Td>
                  <Td>
                    <Badge tone={ratingTone(s.rating)}>
                      {extra.underReview ? `${s.rating} — Under Review` : s.rating}
                    </Badge>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <Pagination
          page={page}
          pageSize={pageSize}
          total={filtered.length}
          onPage={setPage}
        />
      </DataTable>
    </div>
  );
}
