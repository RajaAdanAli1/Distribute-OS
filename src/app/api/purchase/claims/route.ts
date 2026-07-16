import { PrincipalClaimStatus } from "@prisma/client";
import { UserRole } from "@/lib/roles";
import { z } from "zod";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { enqueueClaimDocument } from "@/lib/jobs/queue";
import { calculateEntitlement } from "@/lib/purchase/claims";

const createSchema = z.object({
  principalId: z.string().min(1),
  purchaseSchemeId: z.string().min(1),
  periodStart: z.string(),
  periodEnd: z.string(),
  submit: z.boolean().optional(),
});

async function nextClaimNumber(tenantId: string): Promise<string> {
  const count = await prisma.principalClaim.count({ where: { tenantId } });
  return `CLM-PRN-${String(count + 1).padStart(4, "0")}`;
}

export async function POST(request: Request) {
  return withAuth(request, [UserRole.FINANCE, UserRole.PURCHASE_MGR], async (auth) => {
    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return jsonFail(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const { tenantId } = auth;
    const periodStart = new Date(parsed.data.periodStart);
    const periodEnd = new Date(parsed.data.periodEnd);

    const scheme = await prisma.purchaseScheme.findFirst({
      where: {
        id: parsed.data.purchaseSchemeId,
        tenantId,
        principalId: parsed.data.principalId,
        isDeleted: false,
      },
    });
    if (!scheme) return jsonFail("Purchase scheme not found", 404);

    const entitlement = await calculateEntitlement({
      tenantId,
      principalId: parsed.data.principalId,
      schemeId: scheme.id,
      periodStart,
      periodEnd,
    });

    if (!entitlement.eligible) {
      return jsonFail(
        entitlement.reason ?? "Not eligible for claim under this scheme"
      );
    }

    const claimNumber = await nextClaimNumber(tenantId);
    const submit = parsed.data.submit ?? true;

    const claim = await prisma.principalClaim.create({
      data: {
        tenantId,
        principalId: parsed.data.principalId,
        purchaseSchemeId: scheme.id,
        claimNumber,
        periodStart,
        periodEnd,
        claimedQty: entitlement.claimedQty,
        claimedValue: entitlement.claimedValue,
        status: submit
          ? PrincipalClaimStatus.SUBMITTED
          : PrincipalClaimStatus.PENDING_SUBMISSION,
        submittedAt: submit ? new Date() : null,
      },
      include: { purchaseScheme: true, principal: true },
    });

    // PDF generation via BullMQ — never awaited inline
    await enqueueClaimDocument({ tenantId, claimId: claim.id });

    return jsonOk(claim, "Claim generated", 201);
  });
}

export async function GET(request: Request) {
  return withAuth(request, [UserRole.FINANCE, UserRole.PURCHASE_MGR], async (auth) => {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as PrincipalClaimStatus | null;
    const search = searchParams.get("search") ?? "";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));

    const where = {
      tenantId: auth.tenantId,
      isDeleted: false,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { claimNumber: { contains: search, mode: "insensitive" as const } },
              { principal: { name: { contains: search, mode: "insensitive" as const } } },
              { purchaseScheme: { name: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.principalClaim.count({ where }),
      prisma.principalClaim.findMany({
        where,
        include: { principal: true, purchaseScheme: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const monthClaims = await prisma.principalClaim.findMany({
      where: {
        tenantId: auth.tenantId,
        isDeleted: false,
        createdAt: { gte: monthStart },
      },
    });

    const overdue = await prisma.principalClaim.count({
      where: {
        tenantId: auth.tenantId,
        isDeleted: false,
        status: PrincipalClaimStatus.SUBMITTED,
        submittedAt: {
          lte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
      },
    });

    const totalClaimed = monthClaims.reduce((s, c) => s + c.claimedValue, 0);
    const received = monthClaims
      .filter((c) => c.status === PrincipalClaimStatus.APPROVED)
      .reduce((s, c) => s + c.claimedValue, 0);

    return jsonOk({
      rows,
      total,
      page,
      pageSize,
      kpis: {
        totalClaims: monthClaims.length,
        overdue,
        totalClaimed,
        received,
      },
    });
  });
}
