import { PurchaseOrderStatus } from "@prisma/client";
import { UserRole } from "@/lib/roles";
import { z } from "zod";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { assertTransition } from "@/lib/purchase/lifecycle";
import { enqueuePoNotify } from "@/lib/jobs/queue";

const schema = z.object({
  status: z.nativeEnum(PurchaseOrderStatus),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(request, [UserRole.PURCHASE_MGR], async (auth) => {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return jsonFail("status is required");

    const po = await prisma.purchaseOrder.findFirst({
      where: { id, tenantId: auth.tenantId, isDeleted: false },
      include: { principal: true },
    });
    if (!po) return jsonFail("Purchase order not found", 404);

    try {
      assertTransition(po.status, parsed.data.status);
    } catch (e) {
      return jsonFail(e instanceof Error ? e.message : "Invalid transition");
    }

    const next = parsed.data.status;
    const now = new Date();
    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: next,
        ...(next === PurchaseOrderStatus.SENT ? { sentAt: now } : {}),
        ...(next === PurchaseOrderStatus.ACKNOWLEDGED ? { acknowledgedAt: now } : {}),
        ...(next === PurchaseOrderStatus.CLOSED ? { closedAt: now } : {}),
        ...(next === PurchaseOrderStatus.CANCELLED ? { cancelledAt: now } : {}),
      },
      include: { principal: true, lines: { include: { sku: true } } },
    });

    if (next === PurchaseOrderStatus.SENT) {
      await enqueuePoNotify({
        tenantId: auth.tenantId,
        purchaseOrderId: updated.id,
        principalPhone: updated.principal.phone,
        poNumber: updated.poNumber,
      });
    }

    return jsonOk(updated, `PO status moved to ${next}`);
  });
}
