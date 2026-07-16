import { UserRole } from "@/lib/roles";
import { withAuth } from "@/lib/auth";
import { jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function periodRange(period: string) {
  const [y, m] = period.split("-").map(Number);
  const start = new Date(y, (m ?? 1) - 1, 1);
  const end = new Date(y, m ?? 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export async function GET(request: Request) {
  return withAuth(request, [UserRole.PURCHASE_MGR, UserRole.FINANCE], async (auth) => {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") ?? monthKey(new Date());
    const { start, end } = periodRange(period);

    const principals = await prisma.principal.findMany({
      where: { tenantId: auth.tenantId, isDeleted: false },
    });

    const scorecards = [];

    for (const principal of principals) {
      const pos = await prisma.purchaseOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          principalId: principal.id,
          isDeleted: false,
          createdAt: { gte: start, lte: end },
          status: { notIn: ["DRAFT", "CANCELLED"] },
        },
        include: { grns: true },
      });

      let onTime = 0;
      let delivered = 0;
      for (const po of pos) {
        if (!po.expectedDate || po.grns.length === 0) continue;
        delivered += 1;
        const firstGrn = [...po.grns].sort(
          (a, b) => a.receivedAt.getTime() - b.receivedAt.getTime()
        )[0];
        if (firstGrn.receivedAt <= po.expectedDate) onTime += 1;
      }
      const onTimePct = delivered === 0 ? 0 : Math.round((onTime / delivered) * 100);

      const matches = await prisma.grnMatchResult.findMany({
        where: {
          tenantId: auth.tenantId,
          createdAt: { gte: start, lte: end },
          grn: { principalId: principal.id },
        },
      });

      let varianceSum = 0;
      let varianceN = 0;
      for (const m of matches) {
        const lines = m.variances as { qtyVariance: number; poQty: number }[];
        if (!Array.isArray(lines)) continue;
        for (const line of lines) {
          if (line.poQty > 0) {
            varianceSum += Math.abs(line.qtyVariance) / line.poQty;
            varianceN += 1;
          }
        }
      }
      const avgVariancePct =
        varianceN === 0 ? 0 : Math.round((varianceSum / varianceN) * 1000) / 10;

      const damaged = await prisma.damagedStock.aggregate({
        where: {
          tenantId: auth.tenantId,
          principalId: principal.id,
          isDeleted: false,
          reportedAt: { gte: start, lte: end },
        },
        _sum: { qty: true },
      });
      const totalReceivedQty = await prisma.grnLine.aggregate({
        where: {
          tenantId: auth.tenantId,
          grn: {
            principalId: principal.id,
            receivedAt: { gte: start, lte: end },
            isDeleted: false,
          },
        },
        _sum: { qty: true },
      });
      const dmgQty = damaged._sum.qty ?? 0;
      const recvQty = totalReceivedQty._sum.qty ?? 0;
      const damageRatePct =
        recvQty === 0 ? 0 : Math.round((dmgQty / recvQty) * 1000) / 10;

      const approvedClaims = await prisma.principalClaim.findMany({
        where: {
          tenantId: auth.tenantId,
          principalId: principal.id,
          isDeleted: false,
          status: "APPROVED",
          submittedAt: { not: null },
          resolvedAt: { gte: start, lte: end },
        },
      });

      let claimDaysSum = 0;
      let claimDaysN = 0;
      for (const c of approvedClaims) {
        if (c.submittedAt && c.resolvedAt) {
          claimDaysSum +=
            (c.resolvedAt.getTime() - c.submittedAt.getTime()) / (1000 * 60 * 60 * 24);
          claimDaysN += 1;
        }
      }
      const avgClaimSettlementDays =
        claimDaysN === 0 ? 0 : Math.round((claimDaysSum / claimDaysN) * 10) / 10;

      const accuracyPct = Math.max(0, 100 - avgVariancePct);
      const score = Math.round(
        onTimePct * 0.4 +
          accuracyPct * 0.35 +
          Math.max(0, 100 - damageRatePct * 10) * 0.25
      );
      const rating =
        score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : "D";

      scorecards.push({
        principalId: principal.id,
        name: principal.name,
        period,
        poCount: pos.length,
        onTimePct,
        avgVariancePct,
        damageRatePct,
        avgClaimSettlementDays,
        score,
        rating,
      });
    }

    scorecards.sort((a, b) => b.score - a.score);
    return jsonOk({ period, scorecards });
  });
}
