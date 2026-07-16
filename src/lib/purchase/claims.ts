import { RewardType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function calculateEntitlement(opts: {
  tenantId: string;
  principalId: string;
  schemeId: string;
  periodStart: Date;
  periodEnd: Date;
}) {
  const scheme = await prisma.purchaseScheme.findFirst({
    where: {
      id: opts.schemeId,
      tenantId: opts.tenantId,
      isDeleted: false,
    },
  });
  if (!scheme) {
    return {
      eligible: false,
      reason: "Scheme not found",
      claimedQty: 0,
      claimedValue: 0,
      totalQty: 0,
      totalValue: 0,
      scheme: null,
    };
  }

  const pos = await prisma.purchaseOrder.findMany({
    where: {
      tenantId: opts.tenantId,
      principalId: opts.principalId,
      isDeleted: false,
      status: { notIn: ["DRAFT", "CANCELLED"] },
      createdAt: { gte: opts.periodStart, lte: opts.periodEnd },
    },
    include: { lines: true },
  });

  const totalQty = pos.reduce(
    (s, po) => s + po.lines.reduce((ls, l) => ls + l.qty, 0),
    0
  );
  const totalValue = pos.reduce((s, po) => s + po.totalValue, 0);

  if (totalQty < scheme.thresholdQty) {
    return {
      eligible: false,
      reason: `Purchase qty ${totalQty} below threshold ${scheme.thresholdQty}`,
      claimedQty: totalQty,
      claimedValue: 0,
      totalQty,
      totalValue,
      scheme,
    };
  }

  let claimedValue = 0;
  let claimedQty = totalQty;

  switch (scheme.rewardType) {
    case RewardType.PERCENT_REBATE:
      claimedValue = Math.round((totalValue * scheme.rewardValue) / 10000);
      break;
    case RewardType.FLAT_AMOUNT:
      claimedValue = scheme.rewardValue;
      break;
    case RewardType.FREE_UNITS:
      claimedQty = scheme.rewardValue;
      claimedValue = 0;
      break;
  }

  return {
    eligible: true,
    claimedQty,
    claimedValue,
    totalQty,
    totalValue,
    scheme,
    reason: null as string | null,
  };
}
