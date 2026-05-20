import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

async function getFefoBatches(db: DbClient, productId: string) {
  return db.inventoryBatch.findMany({
    where: {
      productId,
      quantity: {
        gt: 0,
      },
      expiryDate: {
        gt: new Date(),
      },
    },
    orderBy: [{ expiryDate: "asc" }, { receivedAt: "asc" }],
  });
}

export async function findFefoBatch(productId: string, quantity = 1) {
  return prisma.inventoryBatch.findFirst({
    where: {
      productId,
      quantity: {
        gte: quantity,
      },
      expiryDate: {
        gt: new Date(),
      },
    },
    orderBy: [{ expiryDate: "asc" }, { receivedAt: "asc" }],
  });
}

export async function allocateFefoBatches(db: DbClient, productId: string, quantity: number) {
  const batches = await getFefoBatches(db, productId);
  const allocations: Array<{
    batch: Awaited<ReturnType<typeof getFefoBatches>>[number];
    quantity: number;
  }> = [];

  let remaining = quantity;

  for (const batch of batches) {
    if (remaining <= 0) break;
    const takeQuantity = Math.min(batch.quantity, remaining);
    allocations.push({
      batch,
      quantity: takeQuantity,
    });
    remaining -= takeQuantity;
  }

  if (remaining > 0) {
    throw new Error("Insufficient stock in FEFO-eligible batches");
  }

  return allocations;
}

export async function deductFromFefoBatch({
  productId,
  quantity,
  warehouseId,
  referenceId,
  performedById,
}: {
  productId: string;
  quantity: number;
  warehouseId: string;
  referenceId: string;
  performedById?: string;
}) {
  const allocations = await allocateFefoBatches(prisma, productId, quantity);
  let lastUpdatedBatch = null;

  for (const allocation of allocations) {
    const updatedBatch = await prisma.inventoryBatch.update({
      where: { id: allocation.batch.id },
      data: {
        quantity: {
          decrement: allocation.quantity,
        },
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        productId,
        warehouseId,
        batchId: allocation.batch.id,
        type: "SALE",
        referenceType: "ORDER",
        referenceId,
        quantity: -allocation.quantity,
        beforeQty: allocation.batch.quantity,
        afterQty: updatedBatch.quantity,
        unitCost: allocation.batch.salePrice,
        note: "FEFO deduction",
        performedById,
      },
    });

    lastUpdatedBatch = updatedBatch;
  }

  return lastUpdatedBatch;
}
