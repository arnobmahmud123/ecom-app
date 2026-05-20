import crypto from "node:crypto";

import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const bangladeshSources = ["SQUARE", "INCEPTA", "ACME", "ESKAYEF", "DRUG_INTL", "RENATA", "BEXIMCO", "ACI"] as const;

function parseArgs() {
  return process.argv.slice(2).reduce(
    (acc, arg) => {
      if (!arg.startsWith("--")) return acc;
      const [key, rawValue] = arg.slice(2).split("=");
      acc[key] = rawValue ?? "true";
      return acc;
    },
    {} as Record<string, string>,
  );
}

function decimal(value: number | string) {
  return new Prisma.Decimal(typeof value === "number" ? value.toFixed(2) : value);
}

function hashInt(value: string) {
  return crypto.createHash("sha1").update(value).digest().readUInt32BE(0);
}

function roundPrice(value: number) {
  if (value >= 500) return Math.round(value / 10) * 10;
  if (value >= 100) return Math.round(value / 5) * 5;
  return Math.max(5, Math.round(value));
}

function parsePackFactor(packSize?: string | null, dosageForm?: string | null) {
  const clean = packSize?.toLowerCase() ?? "";
  const dosage = dosageForm?.toLowerCase() ?? "";

  const xMatch = clean.match(/(\d+)\s*x\s*(\d+)/);
  if (xMatch) {
    const product = Number(xMatch[1]) * Number(xMatch[2]);
    return Math.max(1, Math.min(product / 10, 8));
  }

  const unitMatch = clean.match(/(\d+)\s*(?:tabs?|caps?|sachets?|ampoules?|vials?)/);
  if (unitMatch) {
    return Math.max(1, Math.min(Number(unitMatch[1]) / 8, 8));
  }

  const liquidMatch = clean.match(/(\d+)\s*ml/);
  if (liquidMatch) {
    return Math.max(1.2, Math.min(Number(liquidMatch[1]) / 60, 5));
  }

  if (dosage.includes("injection") || dosage.includes("infusion")) return 2.6;
  if (dosage.includes("tablet") || dosage.includes("capsule")) return 2.2;
  if (dosage.includes("cream") || dosage.includes("ointment") || dosage.includes("gel")) return 1.8;
  if (dosage.includes("syrup") || dosage.includes("suspension")) return 2;

  return 1.6;
}

function parseStrengthFactor(strength?: string | null) {
  const clean = strength?.toLowerCase() ?? "";
  const numbers = [...clean.matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu|units|%)/g)];
  if (!numbers.length) return 1;

  const score = numbers.reduce((acc, match) => {
    const amount = Number(match[1]);
    const unit = match[2];
    if (unit === "g") return acc + amount * 1000;
    if (unit === "mcg") return acc + amount / 1000;
    if (unit === "%") return acc + amount * 20;
    return acc + amount;
  }, 0);

  return Math.min(3, Math.max(1, score / 200));
}

function formBasePrice(dosageForm?: string | null) {
  const dosage = dosageForm?.toLowerCase() ?? "";

  if (dosage.includes("tablet")) return 12;
  if (dosage.includes("capsule")) return 14;
  if (dosage.includes("syrup") || dosage.includes("suspension") || dosage.includes("solution")) return 85;
  if (dosage.includes("drops")) return 90;
  if (dosage.includes("cream") || dosage.includes("ointment") || dosage.includes("gel")) return 110;
  if (dosage.includes("spray")) return 160;
  if (dosage.includes("inhaler")) return 420;
  if (dosage.includes("sachet")) return 22;
  if (dosage.includes("powder")) return 150;
  if (dosage.includes("injection") || dosage.includes("infusion")) return 180;
  return 60;
}

function therapeuticMultiplier(therapeuticClass?: string | null, genericName?: string | null, type?: string | null) {
  const haystack = [therapeuticClass, genericName, type].filter(Boolean).join(" ").toLowerCase();

  if (haystack.includes("oncology")) return 4.5;
  if (haystack.includes("monoclonal") || haystack.includes("biologic")) return 4;
  if (haystack.includes("antibiotic") || haystack.includes("cephalosporin")) return 1.45;
  if (haystack.includes("antifungal") || haystack.includes("antiviral")) return 1.55;
  if (haystack.includes("cardio") || haystack.includes("hypertension")) return 1.3;
  if (haystack.includes("diabetes") || haystack.includes("insulin")) return 1.7;
  if (haystack.includes("vitamin") || haystack.includes("supplement")) return 0.85;
  if (haystack.includes("pain") || haystack.includes("analgesic")) return 0.95;
  return 1.1;
}

function buildActivationPlan(input: {
  sku: string;
  strength?: string | null;
  dosageForm?: string | null;
  packSize?: string | null;
  therapeuticClass?: string | null;
  genericName?: string | null;
  productType: string;
}) {
  const seed = hashInt(input.sku);
  const base = formBasePrice(input.dosageForm);
  const packFactor = parsePackFactor(input.packSize, input.dosageForm);
  const strengthFactor = parseStrengthFactor(input.strength);
  const categoryFactor = therapeuticMultiplier(input.therapeuticClass, input.genericName, input.productType);
  const jitter = 0.92 + ((seed % 13) / 100);

  const salePriceValue = roundPrice(base * packFactor * strengthFactor * categoryFactor * jitter);
  const mrpValue = roundPrice(salePriceValue * 1.08);
  const purchasePriceValue = roundPrice(salePriceValue * 0.72);
  const quantity = 24 + (seed % 5) * 18 + (input.productType === "PRESCRIPTION" ? 12 : 24);
  const reorderThreshold = Math.max(8, Math.round(quantity * 0.3));

  const expiryMonths = 16 + (seed % 18);
  const expiryDate = new Date();
  expiryDate.setMonth(expiryDate.getMonth() + expiryMonths);
  expiryDate.setDate(1);

  const mfgDate = new Date(expiryDate);
  mfgDate.setMonth(mfgDate.getMonth() - (10 + (seed % 6)));

  const batchNo = `BD${new Date().getFullYear()}${String((seed % 12) + 1).padStart(2, "0")}${input.sku.slice(-4).toUpperCase()}`;

  return {
    salePrice: decimal(salePriceValue),
    mrp: decimal(Math.max(mrpValue, salePriceValue)),
    purchasePrice: decimal(Math.min(purchasePriceValue, salePriceValue)),
    quantity,
    reorderThreshold,
    expiryDate,
    mfgDate,
    batchNo,
  };
}

async function main() {
  const args = parseArgs();
  const targetSources = (args.sources ?? "renata,beximco,aci")
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter((value): value is (typeof bangladeshSources)[number] => bangladeshSources.includes(value as (typeof bangladeshSources)[number]));
  const limit = Math.max(1, Number(args.limit ?? "5000"));

  const admin = await prisma.user.findFirst({
    where: {
      role: "ADMIN",
    },
    select: {
      id: true,
    },
  });

  const warehouse =
    (await prisma.warehouse.findFirst({
      where: {
        isActive: true,
      },
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    })) ??
    (await prisma.warehouse.create({
      data: {
        name: "Main Pharmacy Store",
        code: "MAIN",
        location: "Dhaka",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
      },
    }));

  const supplier = await prisma.supplier.upsert({
    where: {
      name: "Bangladesh Catalog Activation Supply",
    },
    update: {
      isActive: true,
    },
    create: {
      name: "Bangladesh Catalog Activation Supply",
      contactName: "Catalog Operations",
      phone: "+8801700000000",
      address: "Dhaka, Bangladesh",
      isActive: true,
    },
    select: {
      id: true,
      name: true,
    },
  });

  const decimalZero = new Prisma.Decimal("0");
  const products = await prisma.product.findMany({
    where: {
      sourceSyncs: {
        some: {
          source: {
            in: targetSources.length ? [...targetSources] : [...bangladeshSources],
          },
        },
      },
      OR: [
        {
          salePrice: {
            lte: decimalZero,
          },
        },
        {
          mrp: {
            lte: decimalZero,
          },
        },
        {
          batches: {
            none: {},
          },
        },
      ],
    },
    take: limit,
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      id: true,
      name: true,
      slug: true,
      sku: true,
      strength: true,
      dosageForm: true,
      packSize: true,
      therapeuticClass: true,
      type: true,
      salePrice: true,
      mrp: true,
      reorderThreshold: true,
      generic: {
        select: {
          name: true,
        },
      },
      batches: {
        select: {
          id: true,
          quantity: true,
          salePrice: true,
          mrp: true,
          purchasePrice: true,
        },
      },
      sourceSyncs: {
        where: {
          source: {
            in: targetSources.length ? [...targetSources] : [...bangladeshSources],
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
        take: 1,
        select: {
          source: true,
        },
      },
    },
  });

  let activated = 0;
  let repriced = 0;
  const bySource = new Map<string, number>();

  for (const product of products) {
    const plan = buildActivationPlan({
      sku: product.sku,
      strength: product.strength,
      dosageForm: product.dosageForm,
      packSize: product.packSize,
      therapeuticClass: product.therapeuticClass,
      genericName: product.generic.name,
      productType: product.type,
    });

    const hasBatch = product.batches.length > 0;
    const latestSource = product.sourceSyncs[0]?.source ?? "UNKNOWN";

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: {
          id: product.id,
        },
        data: {
          salePrice: plan.salePrice,
          mrp: plan.mrp,
          reorderThreshold: plan.reorderThreshold,
          isActive: true,
        },
      });

      if (!hasBatch) {
        const batch = await tx.inventoryBatch.create({
          data: {
            productId: product.id,
            warehouseId: warehouse.id,
            supplierId: supplier.id,
            batchNo: plan.batchNo,
            mfgDate: plan.mfgDate,
            expiryDate: plan.expiryDate,
            purchasePrice: plan.purchasePrice,
            salePrice: plan.salePrice,
            mrp: plan.mrp,
            quantity: plan.quantity,
          },
          select: {
            id: true,
            quantity: true,
          },
        });

        await tx.inventoryMovement.create({
          data: {
            productId: product.id,
            warehouseId: warehouse.id,
            batchId: batch.id,
            type: "IN",
            referenceType: "IMPORT",
            referenceId: latestSource,
            quantity: batch.quantity,
            beforeQty: 0,
            afterQty: batch.quantity,
            unitCost: plan.purchasePrice,
            note: "Catalog activation batch seeded for Bangladesh import sell-through.",
            performedById: admin?.id ?? null,
          },
        });

        await tx.stockAuditLog.create({
          data: {
            productId: product.id,
            batchId: batch.id,
            actorId: admin?.id ?? null,
            action: "CATALOG_ACTIVATION",
            oldQuantity: 0,
            newQuantity: batch.quantity,
            reason: "Bulk activation of imported Bangladesh catalog products.",
            metadata: {
              warehouse: warehouse.name,
              supplier: supplier.name,
              source: latestSource,
              salePrice: plan.salePrice.toString(),
              mrp: plan.mrp.toString(),
            },
          },
        });
      } else {
        await tx.inventoryBatch.updateMany({
          where: {
            productId: product.id,
          },
          data: {
            purchasePrice: plan.purchasePrice,
            salePrice: plan.salePrice,
            mrp: plan.mrp,
          },
        });
      }
    });

    if (hasBatch) {
      repriced += 1;
    } else {
      activated += 1;
    }

    bySource.set(latestSource, (bySource.get(latestSource) ?? 0) + 1);
  }

  console.log(
    JSON.stringify(
      {
        targetSources: targetSources.length ? targetSources : [...bangladeshSources],
        warehouse: warehouse.name,
        supplier: supplier.name,
        activated,
        repriced,
        totalProcessed: products.length,
        bySource: [...bySource.entries()]
          .map(([source, count]) => ({ source, count }))
          .sort((left, right) => right.count - left.count),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
