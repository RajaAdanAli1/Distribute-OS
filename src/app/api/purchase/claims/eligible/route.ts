import { UserRole } from "@/lib/roles";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { calculateEntitlement } from "@/lib/purchase/claims";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  return withAuth(request, [UserRole.FINANCE, UserRole.PURCHASE_MGR], async (auth) => {
    const { searchParams } = new URL(request.url);
    const principalId = searchParams.get("principalId");
    const periodStart = searchParams.get("periodStart");
    const periodEnd = searchParams.get("periodEnd");
    const schemeId = searchParams.get("schemeId");

    if (!principalId || !periodStart || !periodEnd) {
      return jsonFail("principalId, periodStart, and periodEnd are required");
    }

    const start = new Date(periodStart);
    const end = new Date(periodEnd);

    const schemes = await prisma.purchaseScheme.findMany({
      where: {
        tenantId: auth.tenantId,
        principalId,
        isDeleted: false,
        ...(schemeId ? { id: schemeId } : {}),
        startDate: { lte: end },
        endDate: { gte: start },
      },
    });

    const results = [];
    for (const scheme of schemes) {
      const entitlement = await calculateEntitlement({
        tenantId: auth.tenantId,
        principalId,
        schemeId: scheme.id,
        periodStart: start,
        periodEnd: end,
      });
      results.push(entitlement);
    }

    return jsonOk(results);
  });
}
