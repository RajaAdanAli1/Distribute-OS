import { LedgerEntryType } from "@prisma/client";
import { UserRole } from "@/lib/roles";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/**
 * Chronological ledger with running balance for one principal.
 * Sources: PO invoices (via FULLY/PARTIALLY received), payments, credit notes, approved claims.
 * Prefer stored PrincipalLedgerEntry rows; if empty, compute on the fly and optionally persist later.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(
    request,
    [UserRole.FINANCE, UserRole.PURCHASE_MGR],
    async (auth) => {
      const { id } = await params;

      const principal = await prisma.principal.findFirst({
        where: { id, tenantId: auth.tenantId, isDeleted: false },
      });
      if (!principal) return jsonFail("Principal not found", 404);

      let entries = await prisma.principalLedgerEntry.findMany({
        where: { tenantId: auth.tenantId, principalId: id, isDeleted: false },
        orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
      });

      if (entries.length === 0) {
        entries = await computeAndPersistLedger(auth.tenantId, id);
      }

      const { searchParams } = new URL(request.url);
      const page = Math.max(1, Number(searchParams.get("page") ?? 1));
      const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 20)));

      // Return newest-first for UI
      const reversed = [...entries].reverse();
      const slice = reversed.slice((page - 1) * pageSize, page * pageSize);

      const balance = entries.length ? entries[entries.length - 1].runningBalance : 0;

      const ytdStart = new Date(new Date().getFullYear(), 0, 1);
      const ytdPurchases = entries
        .filter((e) => e.type === LedgerEntryType.INVOICE && e.entryDate >= ytdStart)
        .reduce((s, e) => s + e.amount, 0);

      return jsonOk({
        principal,
        balance,
        ytdPurchases,
        entries: slice,
        total: entries.length,
        page,
        pageSize,
      });
    }
  );
}

async function computeAndPersistLedger(tenantId: string, principalId: string) {
  type Raw = {
    type: LedgerEntryType;
    amount: number;
    isDebit: boolean;
    referenceId: string | null;
    referenceType: string;
    description: string;
    entryDate: Date;
  };

  const raw: Raw[] = [];

  const pos = await prisma.purchaseOrder.findMany({
    where: {
      tenantId,
      principalId,
      isDeleted: false,
      status: { in: ["PARTIALLY_RECEIVED", "FULLY_RECEIVED", "CLOSED"] },
    },
  });
  for (const po of pos) {
    raw.push({
      type: LedgerEntryType.INVOICE,
      amount: po.totalValue,
      isDebit: true,
      referenceId: po.id,
      referenceType: "PurchaseOrder",
      description: `Goods received — ${po.poNumber}`,
      entryDate: po.updatedAt,
    });
  }

  const payments = await prisma.payment.findMany({
    where: { tenantId, principalId, isDeleted: false },
  });
  for (const p of payments) {
    raw.push({
      type: LedgerEntryType.PAYMENT,
      amount: p.amount,
      isDebit: false,
      referenceId: p.id,
      referenceType: "Payment",
      description: `Payment made — ${p.method}`,
      entryDate: p.paidAt,
    });
  }

  const notes = await prisma.creditNote.findMany({
    where: { tenantId, principalId, isDeleted: false },
  });
  for (const n of notes) {
    raw.push({
      type: LedgerEntryType.CREDIT_NOTE,
      amount: n.amount,
      isDebit: false,
      referenceId: n.id,
      referenceType: "CreditNote",
      description: n.reason ?? "Credit note",
      entryDate: n.issuedAt,
    });
  }

  const claims = await prisma.principalClaim.findMany({
    where: {
      tenantId,
      principalId,
      isDeleted: false,
      status: "APPROVED",
    },
  });
  for (const c of claims) {
    raw.push({
      type: LedgerEntryType.CLAIM_SETTLEMENT,
      amount: c.claimedValue,
      isDebit: false,
      referenceId: c.id,
      referenceType: "PrincipalClaim",
      description: `Scheme claim credit — ${c.claimNumber}`,
      entryDate: c.resolvedAt ?? c.updatedAt,
    });
  }

  raw.sort((a, b) => a.entryDate.getTime() - b.entryDate.getTime());

  let running = 0;
  const created = [];
  for (const r of raw) {
    running += r.isDebit ? r.amount : -r.amount;
    const entry = await prisma.principalLedgerEntry.create({
      data: {
        tenantId,
        principalId,
        type: r.type,
        amount: r.amount,
        isDebit: r.isDebit,
        referenceId: r.referenceId,
        referenceType: r.referenceType,
        description: r.description,
        runningBalance: running,
        entryDate: r.entryDate,
      },
    });
    created.push(entry);
  }
  return created;
}
