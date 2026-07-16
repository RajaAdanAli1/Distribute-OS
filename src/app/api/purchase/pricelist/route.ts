import { UserRole } from "@/lib/roles";
import { z } from "zod";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { PriceTier } from "@prisma/client";

const upsertSchema = z.object({
  principalId: z.string().min(1),
  skuId: z.string().min(1),
  tier: z.nativeEnum(PriceTier).default(PriceTier.A),
  unitPrice: z.number().int().positive(),
  effectiveFrom: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  effectiveTo: z
    .string()
    .datetime()
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}/))
    .nullable()
    .optional(),
  id: z.string().optional(),
});

export async function POST(request: Request) {
  return withAuth(request, [UserRole.PURCHASE_MGR], async (auth) => {
    const body = await request.json().catch(() => null);
    const parsed = upsertSchema.safeParse(body);
    if (!parsed.success) {
      return jsonFail(parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    const { tenantId } = auth;
    const data = parsed.data;
    const effectiveFrom = new Date(data.effectiveFrom);
    const effectiveTo = data.effectiveTo ? new Date(data.effectiveTo) : null;

    if (effectiveTo && effectiveTo < effectiveFrom) {
      return jsonFail("effectiveTo must be on or after effectiveFrom");
    }

    const principal = await prisma.principal.findFirst({
      where: { id: data.principalId, tenantId, isDeleted: false },
    });
    if (!principal) return jsonFail("Principal not found", 404);

    const sku = await prisma.sku.findFirst({
      where: { id: data.skuId, tenantId, isDeleted: false },
    });
    if (!sku) return jsonFail("SKU not found", 404);

    if (data.id) {
      const existing = await prisma.priceList.findFirst({
        where: { id: data.id, tenantId, isDeleted: false },
      });
      if (!existing) return jsonFail("Price list entry not found", 404);

      const updated = await prisma.priceList.update({
        where: { id: data.id },
        data: {
          tier: data.tier,
          unitPrice: data.unitPrice,
          effectiveFrom,
          effectiveTo,
          expiringSoon: false,
        },
        include: { sku: true, principal: true },
      });
      return jsonOk(updated, "Price list entry updated");
    }

    const latest = await prisma.priceList.findFirst({
      where: {
        tenantId,
        principalId: data.principalId,
        skuId: data.skuId,
        tier: data.tier,
        isDeleted: false,
      },
      orderBy: { version: "desc" },
    });

    const created = await prisma.priceList.create({
      data: {
        tenantId,
        principalId: data.principalId,
        skuId: data.skuId,
        tier: data.tier,
        unitPrice: data.unitPrice,
        effectiveFrom,
        effectiveTo,
        version: (latest?.version ?? 0) + 1,
      },
      include: { sku: true, principal: true },
    });

    return jsonOk(created, "Price list entry created", 201);
  });
}

export async function GET(request: Request) {
  return withAuth(
    request,
    [UserRole.PURCHASE_MGR, UserRole.FINANCE, UserRole.WH_MGR],
    async (auth) => {
      const { searchParams } = new URL(request.url);
      const principalId = searchParams.get("principalId") ?? undefined;
      const search = searchParams.get("search") ?? "";
      const page = Math.max(1, Number(searchParams.get("page") ?? 1));
      const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));
      const sort = searchParams.get("sort") ?? "effectiveFrom";
      const order = searchParams.get("order") === "asc" ? "asc" : "desc";

      const where = {
        tenantId: auth.tenantId,
        isDeleted: false,
        ...(principalId ? { principalId } : {}),
        ...(search
          ? {
              OR: [
                { sku: { name: { contains: search, mode: "insensitive" as const } } },
                { principal: { name: { contains: search, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      };

      const [total, rows] = await Promise.all([
        prisma.priceList.count({ where }),
        prisma.priceList.findMany({
          where,
          include: { sku: true, principal: true },
          orderBy: { [sort]: order },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      // Group summary by principal
      const principals = await prisma.principal.findMany({
        where: { tenantId: auth.tenantId, isDeleted: false },
        include: {
          priceLists: {
            where: { isDeleted: false },
            select: { id: true, version: true, updatedAt: true, effectiveTo: true, expiringSoon: true },
          },
        },
      });

      const summaries = principals.map((p) => {
        const versions = p.priceLists.map((x) => x.version);
        const maxVer = versions.length ? Math.max(...versions) : 0;
        const latest = p.priceLists.sort(
          (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
        )[0];
        return {
          principalId: p.id,
          name: p.name,
          activeVersion: maxVer,
          skuCount: new Set(p.priceLists.map((x) => x.id)).size,
          lastUpdated: latest?.updatedAt ?? null,
          expiringSoon: p.priceLists.some((x) => x.expiringSoon),
          nextReview: latest?.effectiveTo ?? null,
        };
      });

      return jsonOk({ rows, total, page, pageSize, summaries });
    }
  );
}
