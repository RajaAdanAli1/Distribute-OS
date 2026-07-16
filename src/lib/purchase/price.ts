import { prisma } from "@/lib/prisma";
import type { PriceList, PriceTier } from "@prisma/client";

/** Select the currently-effective PriceList entry for a SKU/principal. */
export async function getActivePrice(opts: {
  tenantId: string;
  skuId: string;
  principalId: string;
  tier?: PriceTier;
  asOf?: Date;
}): Promise<PriceList | null> {
  const asOf = opts.asOf ?? new Date();
  return prisma.priceList.findFirst({
    where: {
      tenantId: opts.tenantId,
      skuId: opts.skuId,
      principalId: opts.principalId,
      isDeleted: false,
      effectiveFrom: { lte: asOf },
      OR: [{ effectiveTo: null }, { effectiveTo: { gte: asOf } }],
      ...(opts.tier ? { tier: opts.tier } : {}),
    },
    orderBy: [{ effectiveFrom: "desc" }, { version: "desc" }],
  });
}

export async function flagExpiringPriceLists(
  tenantId: string,
  withinDays = 7
): Promise<number> {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() + withinDays);

  const result = await prisma.priceList.updateMany({
    where: {
      tenantId,
      isDeleted: false,
      effectiveTo: { gte: now, lte: cutoff },
      expiringSoon: false,
    },
    data: { expiringSoon: true },
  });

  return result.count;
}
