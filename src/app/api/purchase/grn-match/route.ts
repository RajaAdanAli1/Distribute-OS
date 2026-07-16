import { UserRole } from "@/lib/roles";
import { z } from "zod";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { matchGrnAgainstPo } from "@/lib/purchase/match";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  grnId: z.string().min(1),
  qtyTolerancePct: z.number().min(0).max(100).optional(),
});

export async function POST(request: Request) {
  return withAuth(
    request,
    [UserRole.PURCHASE_MGR, UserRole.WH_MGR],
    async (auth) => {
      const body = await request.json().catch(() => null);
      const parsed = schema.safeParse(body);
      if (!parsed.success) return jsonFail("grnId is required");

      try {
        const result = await matchGrnAgainstPo({
          grnId: parsed.data.grnId,
          tenantId: auth.tenantId,
          qtyTolerancePct: parsed.data.qtyTolerancePct,
        });
        return jsonOk(result, result.matched ? "GRN matched" : "Variances flagged");
      } catch (e) {
        return jsonFail(e instanceof Error ? e.message : "Match failed", 400);
      }
    }
  );
}

export async function GET(request: Request) {
  return withAuth(
    request,
    [UserRole.PURCHASE_MGR, UserRole.WH_MGR, UserRole.FINANCE],
    async (auth) => {
      const { searchParams } = new URL(request.url);
      const page = Math.max(1, Number(searchParams.get("page") ?? 1));
      const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));
      const search = searchParams.get("search") ?? "";

      const where = {
        tenantId: auth.tenantId,
        isDeleted: false,
        ...(search
          ? {
              OR: [
                { grnNumber: { contains: search, mode: "insensitive" as const } },
                { purchaseOrder: { poNumber: { contains: search, mode: "insensitive" as const } } },
                { principal: { name: { contains: search, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      };

      const [total, grns] = await Promise.all([
        prisma.grn.count({ where }),
        prisma.grn.findMany({
          where,
          include: {
            principal: true,
            purchaseOrder: true,
            matchResult: true,
            lines: true,
          },
          orderBy: { receivedAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      const varianceCount = await prisma.grnMatchResult.count({
        where: { tenantId: auth.tenantId, status: "VARIANCE" },
      });
      const matchedCount = await prisma.grnMatchResult.count({
        where: {
          tenantId: auth.tenantId,
          status: "MATCHED",
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      });

      return jsonOk({
        rows: grns,
        total,
        page,
        pageSize,
        kpis: { varianceCount, matchedCount },
      });
    }
  );
}
