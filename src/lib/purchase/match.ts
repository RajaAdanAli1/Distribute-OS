import { PurchaseOrderStatus, GrnMatchStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type VarianceLine = {
  skuId: string;
  skuName: string;
  poQty: number;
  grnQty: number;
  poUnitCost: number;
  grnUnitCost: number;
  qtyVariance: number;
  priceVariance: number;
  flagged: boolean;
  reason: string | null;
};

export type MatchResult = {
  matched: boolean;
  variances: VarianceLine[];
  status: GrnMatchStatus;
  poStatus: PurchaseOrderStatus;
};

/**
 * 3-way match: PO vs GRN (qty + unit cost). Supplier invoice cost lives on GRN line.
 * Tolerance default 0% — any qty miss or non-zero price delta is flagged.
 */
export async function matchGrnAgainstPo(opts: {
  grnId: string;
  tenantId: string;
  qtyTolerancePct?: number;
}): Promise<MatchResult> {
  const tolerance = opts.qtyTolerancePct ?? 0;

  return prisma.$transaction(async (tx) => {
    const grn = await tx.grn.findFirst({
      where: { id: opts.grnId, tenantId: opts.tenantId, isDeleted: false },
      include: {
        lines: { include: { sku: true } },
        purchaseOrder: { include: { lines: { include: { sku: true } } } },
      },
    });

    if (!grn) throw new Error("GRN not found");
    const po = grn.purchaseOrder;
    if (!po || po.isDeleted) throw new Error("Linked Purchase Order not found");

    const variances: VarianceLine[] = [];

    for (const poLine of po.lines) {
      const grnLine = grn.lines.find((l) => l.skuId === poLine.skuId);
      const grnQty = grnLine?.qty ?? 0;
      const grnUnitCost = grnLine?.unitCost ?? 0;
      const qtyVariance = grnQty - poLine.qty;
      const priceVariance = grnUnitCost - poLine.unitPrice;

      const absQtyPct =
        poLine.qty === 0 ? (grnQty === 0 ? 0 : 100) : (Math.abs(qtyVariance) / poLine.qty) * 100;

      const qtyFlag = absQtyPct > tolerance;
      const priceFlag = priceVariance !== 0;
      const flagged = qtyFlag || priceFlag;

      let reason: string | null = null;
      if (qtyFlag && priceFlag) {
        const dir = qtyVariance < 0 ? "short" : "over";
        reason = `Received ${grnQty}, ordered ${poLine.qty} — ${dir} by ${Math.abs(qtyVariance)} cartons; price ${priceVariance > 0 ? "+" : ""}${priceVariance} paisa/unit`;
      } else if (qtyFlag) {
        const dir = qtyVariance < 0 ? "short" : "over";
        reason = `Received ${grnQty}, ordered ${poLine.qty} — ${dir} by ${Math.abs(qtyVariance)} cartons`;
      } else if (priceFlag) {
        reason = `Invoice price differs from PO by ${priceVariance > 0 ? "+" : ""}${priceVariance} paisa/unit`;
      }

      // Update received qty on PO line
      await tx.purchaseOrderLine.update({
        where: { id: poLine.id },
        data: { receivedQty: grnQty },
      });

      variances.push({
        skuId: poLine.skuId,
        skuName: poLine.sku.name,
        poQty: poLine.qty,
        grnQty,
        poUnitCost: poLine.unitPrice,
        grnUnitCost,
        qtyVariance,
        priceVariance,
        flagged,
        reason,
      });
    }

    // SKUs on GRN not on PO
    for (const grnLine of grn.lines) {
      if (!po.lines.some((l) => l.skuId === grnLine.skuId)) {
        variances.push({
          skuId: grnLine.skuId,
          skuName: grnLine.sku.name,
          poQty: 0,
          grnQty: grnLine.qty,
          poUnitCost: 0,
          grnUnitCost: grnLine.unitCost,
          qtyVariance: grnLine.qty,
          priceVariance: grnLine.unitCost,
          flagged: true,
          reason: `Received ${grnLine.qty} of SKU not on PO`,
        });
      }
    }

    const matched = variances.every((v) => !v.flagged);
    const allFullyReceived = po.lines.every((l) => {
      const v = variances.find((x) => x.skuId === l.skuId);
      return v && v.grnQty >= l.qty;
    });

    const poStatus = allFullyReceived
      ? PurchaseOrderStatus.FULLY_RECEIVED
      : PurchaseOrderStatus.PARTIALLY_RECEIVED;

    const matchStatus = matched ? GrnMatchStatus.MATCHED : GrnMatchStatus.VARIANCE;

    // Only advance PO if currently ACKNOWLEDGED or PARTIALLY_RECEIVED
    const advanceable: PurchaseOrderStatus[] = [
      PurchaseOrderStatus.ACKNOWLEDGED,
      PurchaseOrderStatus.PARTIALLY_RECEIVED,
      PurchaseOrderStatus.SENT,
    ];
    if (advanceable.includes(po.status) && po.status !== poStatus) {
      // SENT → must go through ACKNOWLEDGED first is skipped only for receive flow from warehouse;
      // guide says auto-update to PARTIALLY/FULLY based on match — allow from ACKNOWLEDGED+
      if (
        po.status === PurchaseOrderStatus.ACKNOWLEDGED ||
        po.status === PurchaseOrderStatus.PARTIALLY_RECEIVED
      ) {
        await tx.purchaseOrder.update({
          where: { id: po.id },
          data: { status: poStatus },
        });
      }
    }

    await tx.grnMatchResult.upsert({
      where: { grnId: grn.id },
      create: {
        tenantId: opts.tenantId,
        grnId: grn.id,
        poId: po.id,
        status: matchStatus,
        matched,
        variances,
      },
      update: {
        status: matchStatus,
        matched,
        variances,
      },
    });

    return { matched, variances, status: matchStatus, poStatus };
  });
}
