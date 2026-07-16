import { PurchaseOrderStatus } from "@prisma/client";
import { UserRole } from "@/lib/roles";
import { z } from "zod";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getActivePrice } from "@/lib/purchase/price";

const createSchema = z.object({
  principalId: z.string().min(1),
  expectedDate: z.string().optional().nullable(),
  lines: z
    .array(
      z.object({
        skuId: z.string().min(1),
        qty: z.number().int().positive(),
      })
    )
    .min(1),
});

async function nextPoNumber(tenantId: string): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.purchaseOrder.count({
    where: { tenantId, poNumber: { startsWith: `PO-${year}-` } },
  });
  return `PO-${year}-${String(count + 1).padStart(4, "0")}`;
}

export async function POST(request: Request) {
  return withAuth(request, [UserRole.PURCHASE_MGR], async (auth) => {
    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return jsonFail(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const { tenantId } = auth;
    const { principalId, expectedDate, lines } = parsed.data;

    const principal = await prisma.principal.findFirst({
      where: { id: principalId, tenantId, isDeleted: false },
    });
    if (!principal) return jsonFail("Principal not found", 404);

    const pricedLines: {
      skuId: string;
      qty: number;
      unitPrice: number;
      lineTotal: number;
    }[] = [];

    for (const line of lines) {
      const price = await getActivePrice({
        tenantId,
        skuId: line.skuId,
        principalId,
      });
      if (!price) {
        return jsonFail(
          `No active price list for SKU ${line.skuId}. Add a price list entry before creating the PO.`
        );
      }
      pricedLines.push({
        skuId: line.skuId,
        qty: line.qty,
        unitPrice: price.unitPrice,
        lineTotal: price.unitPrice * line.qty,
      });
    }

    const totalValue = pricedLines.reduce((s, l) => s + l.lineTotal, 0);
    const poNumber = await nextPoNumber(tenantId);

    const po = await prisma.purchaseOrder.create({
      data: {
        tenantId,
        principalId,
        poNumber,
        status: PurchaseOrderStatus.DRAFT,
        totalValue,
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        lines: {
          create: pricedLines.map((l) => ({
            tenantId,
            skuId: l.skuId,
            qty: l.qty,
            unitPrice: l.unitPrice,
            lineTotal: l.lineTotal,
          })),
        },
      },
      include: {
        principal: true,
        lines: { include: { sku: true } },
      },
    });

    return jsonOk(po, "Purchase order created", 201);
  });
}

export async function GET(request: Request) {
  return withAuth(
    request,
    [UserRole.PURCHASE_MGR, UserRole.WH_MGR, UserRole.FINANCE],
    async (auth) => {
      const { searchParams } = new URL(request.url);
      const status = searchParams.get("status") as PurchaseOrderStatus | null;
      const principalId = searchParams.get("principalId");
      const search = searchParams.get("search") ?? "";
      const page = Math.max(1, Number(searchParams.get("page") ?? 1));
      const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));
      const sort = searchParams.get("sort") ?? "createdAt";
      const order = searchParams.get("order") === "asc" ? "asc" : "desc";

      const where = {
        tenantId: auth.tenantId,
        isDeleted: false,
        ...(status ? { status } : {}),
        ...(principalId ? { principalId } : {}),
        ...(search
          ? {
              OR: [
                { poNumber: { contains: search, mode: "insensitive" as const } },
                { principal: { name: { contains: search, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      };

      const [total, rows] = await Promise.all([
        prisma.purchaseOrder.count({ where }),
        prisma.purchaseOrder.findMany({
          where,
          include: {
            principal: true,
            lines: true,
            _count: { select: { lines: true } },
          },
          orderBy: { [sort]: order },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      const openStatuses: PurchaseOrderStatus[] = [
        PurchaseOrderStatus.DRAFT,
        PurchaseOrderStatus.SENT,
        PurchaseOrderStatus.ACKNOWLEDGED,
        PurchaseOrderStatus.PARTIALLY_RECEIVED,
        PurchaseOrderStatus.FULLY_RECEIVED,
      ];

      const [openCount, pendingCount, closedQuarter, openValue] = await Promise.all([
        prisma.purchaseOrder.count({
          where: { tenantId: auth.tenantId, isDeleted: false, status: { in: openStatuses } },
        }),
        prisma.purchaseOrder.count({
          where: {
            tenantId: auth.tenantId,
            isDeleted: false,
            status: PurchaseOrderStatus.SENT,
          },
        }),
        prisma.purchaseOrder.count({
          where: {
            tenantId: auth.tenantId,
            isDeleted: false,
            status: PurchaseOrderStatus.CLOSED,
            closedAt: { gte: quarterStart() },
          },
        }),
        prisma.purchaseOrder.aggregate({
          where: {
            tenantId: auth.tenantId,
            isDeleted: false,
            status: { in: openStatuses },
          },
          _sum: { totalValue: true },
        }),
      ]);

      return jsonOk({
        rows,
        total,
        page,
        pageSize,
        kpis: {
          openCount,
          pendingCount,
          closedQuarter,
          openValue: openValue._sum.totalValue ?? 0,
        },
      });
    }
  );
}

function quarterStart() {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) * 3;
  return new Date(now.getFullYear(), q, 1);
}
