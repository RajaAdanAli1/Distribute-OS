import { PrismaClient, PriceTier, PurchaseOrderStatus, PurchaseSchemeType, RewardType, PrincipalClaimStatus } from "@prisma/client";

const prisma = new PrismaClient();
const TENANT = "tenant_demo";

async function main() {
  await prisma.grnMatchResult.deleteMany({ where: { tenantId: TENANT } });
  await prisma.grnLine.deleteMany({ where: { tenantId: TENANT } });
  await prisma.grn.deleteMany({ where: { tenantId: TENANT } });
  await prisma.purchaseOrderLine.deleteMany({ where: { tenantId: TENANT } });
  await prisma.purchaseOrder.deleteMany({ where: { tenantId: TENANT } });
  await prisma.principalClaim.deleteMany({ where: { tenantId: TENANT } });
  await prisma.purchaseScheme.deleteMany({ where: { tenantId: TENANT } });
  await prisma.principalLedgerEntry.deleteMany({ where: { tenantId: TENANT } });
  await prisma.payment.deleteMany({ where: { tenantId: TENANT } });
  await prisma.creditNote.deleteMany({ where: { tenantId: TENANT } });
  await prisma.damagedStock.deleteMany({ where: { tenantId: TENANT } });
  await prisma.priceList.deleteMany({ where: { tenantId: TENANT } });
  await prisma.sku.deleteMany({ where: { tenantId: TENANT } });
  await prisma.principal.deleteMany({ where: { tenantId: TENANT } });

  const frito = await prisma.principal.create({
    data: {
      tenantId: TENANT,
      name: "Frito-Lay Pakistan (Pvt.) Ltd.",
      ntn: "1234567-8",
      contactPerson: "Ahmed Khan",
      phone: "+923001234567",
      paymentTerms: 45,
    },
  });
  const pepsi = await prisma.principal.create({
    data: {
      tenantId: TENANT,
      name: "Pepsi-Cola International",
      ntn: "2345678-9",
      contactPerson: "Sara Ali",
      phone: "+923009876543",
      paymentTerms: 30,
    },
  });
  const engro = await prisma.principal.create({
    data: {
      tenantId: TENANT,
      name: "Engro Foods Limited",
      paymentTerms: 30,
    },
  });

  const lays = await prisma.sku.create({
    data: { tenantId: TENANT, code: "LAYS-CLS-15", name: "Lays Classic 15g × 24" },
  });
  const cheetos = await prisma.sku.create({
    data: { tenantId: TENANT, code: "CHT-CRN-18", name: "Cheetos Crunchy 18g × 24" },
  });
  const pepsi250 = await prisma.sku.create({
    data: { tenantId: TENANT, code: "PEP-250-24", name: "Pepsi 250ml × 24" },
  });
  const olpers = await prisma.sku.create({
    data: { tenantId: TENANT, code: "OLP-FC-1L", name: "Olpers Full Cream 1L × 12" },
  });
  const olpersLite = await prisma.sku.create({
    data: { tenantId: TENANT, code: "OLP-LT-1L", name: "Olpers Lite 1L × 12" },
  });

  const from = new Date("2026-06-01");
  await prisma.priceList.createMany({
    data: [
      { tenantId: TENANT, principalId: frito.id, skuId: lays.id, tier: PriceTier.A, unitPrice: 384000, effectiveFrom: from, version: 8 },
      { tenantId: TENANT, principalId: frito.id, skuId: cheetos.id, tier: PriceTier.A, unitPrice: 480000, effectiveFrom: from, version: 8 },
      { tenantId: TENANT, principalId: pepsi.id, skuId: pepsi250.id, tier: PriceTier.A, unitPrice: 360000, effectiveFrom: from, version: 5 },
      { tenantId: TENANT, principalId: engro.id, skuId: olpers.id, tier: PriceTier.A, unitPrice: 380000, effectiveFrom: from, version: 11, effectiveTo: new Date("2026-07-05"), expiringSoon: true },
      { tenantId: TENANT, principalId: engro.id, skuId: olpersLite.id, tier: PriceTier.A, unitPrice: 390000, effectiveFrom: from, version: 11 },
    ],
  });

  const po = await prisma.purchaseOrder.create({
    data: {
      tenantId: TENANT,
      principalId: engro.id,
      poNumber: "PO-2026-0305",
      status: PurchaseOrderStatus.ACKNOWLEDGED,
      totalValue: 70200000,
      expectedDate: new Date("2026-06-27"),
      sentAt: new Date("2026-06-20"),
      acknowledgedAt: new Date("2026-06-21"),
      lines: {
        create: [
          { tenantId: TENANT, skuId: olpers.id, qty: 120, unitPrice: 380000, lineTotal: 45600000 },
          { tenantId: TENANT, skuId: olpersLite.id, qty: 60, unitPrice: 390000, lineTotal: 23400000 },
        ],
      },
    },
  });

  const grn = await prisma.grn.create({
    data: {
      tenantId: TENANT,
      grnNumber: "GRN-2026-0845",
      poId: po.id,
      principalId: engro.id,
      supplierInvoice: "SI-ENG-9920",
      receivedAt: new Date("2026-06-28"),
      lines: {
        create: [
          { tenantId: TENANT, skuId: olpers.id, qty: 120, unitCost: 395000 },
          { tenantId: TENANT, skuId: olpersLite.id, qty: 54, unitCost: 390000 },
        ],
      },
    },
  });

  const scheme = await prisma.purchaseScheme.create({
    data: {
      tenantId: TENANT,
      principalId: pepsi.id,
      name: "Volume Slab Discount — June",
      type: PurchaseSchemeType.VOLUME_REBATE,
      thresholdQty: 100,
      rewardType: RewardType.FLAT_AMOUNT,
      rewardValue: 9640000,
      startDate: new Date("2026-06-01"),
      endDate: new Date("2026-06-30"),
    },
  });

  await prisma.principalClaim.create({
    data: {
      tenantId: TENANT,
      principalId: pepsi.id,
      purchaseSchemeId: scheme.id,
      claimNumber: "CLM-PRN-0021",
      periodStart: new Date("2026-06-01"),
      periodEnd: new Date("2026-06-30"),
      claimedQty: 500,
      claimedValue: 9640000,
      status: PrincipalClaimStatus.SUBMITTED,
      submittedAt: new Date(Date.now() - 42 * 24 * 60 * 60 * 1000),
    },
  });

  console.log("Seeded tenant_demo");
  console.log({ frito: frito.id, pepsi: pepsi.id, engro: engro.id, po: po.id, grn: grn.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
