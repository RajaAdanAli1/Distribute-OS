import { PurchaseOrderStatus } from "@prisma/client";

const FORWARD: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  DRAFT: [PurchaseOrderStatus.SENT, PurchaseOrderStatus.CANCELLED],
  SENT: [PurchaseOrderStatus.ACKNOWLEDGED, PurchaseOrderStatus.CANCELLED],
  ACKNOWLEDGED: [
    PurchaseOrderStatus.PARTIALLY_RECEIVED,
    PurchaseOrderStatus.FULLY_RECEIVED,
    PurchaseOrderStatus.CANCELLED,
  ],
  PARTIALLY_RECEIVED: [
    PurchaseOrderStatus.FULLY_RECEIVED,
    PurchaseOrderStatus.CLOSED,
    PurchaseOrderStatus.CANCELLED,
  ],
  FULLY_RECEIVED: [PurchaseOrderStatus.CLOSED],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransition(
  from: PurchaseOrderStatus,
  to: PurchaseOrderStatus
): boolean {
  if (from === to) return false;
  return FORWARD[from]?.includes(to) ?? false;
}

export function assertTransition(
  from: PurchaseOrderStatus,
  to: PurchaseOrderStatus
): void {
  if (!canTransition(from, to)) {
    throw new Error(
      `Invalid PO status transition: ${from} → ${to}. Status only moves forward (or Cancel).`
    );
  }
}

export const PO_STATUS_LABEL: Record<PurchaseOrderStatus, string> = {
  DRAFT: "Draft",
  SENT: "Pending Confirmation",
  ACKNOWLEDGED: "Confirmed",
  PARTIALLY_RECEIVED: "Partial",
  FULLY_RECEIVED: "Fully Received",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

export const PO_STATUS_BADGE: Record<
  PurchaseOrderStatus,
  "muted" | "warning" | "info" | "gold" | "success" | "danger" | "primary"
> = {
  DRAFT: "muted",
  SENT: "warning",
  ACKNOWLEDGED: "info",
  PARTIALLY_RECEIVED: "gold",
  FULLY_RECEIVED: "success",
  CLOSED: "success",
  CANCELLED: "danger",
};
