import fs from "node:fs/promises";
import path from "node:path";

import { inventoryToCsv, ordersToXlsx } from "@/lib/reports/export";
import { prisma } from "@/lib/prisma";

async function main() {
  const outDir = path.join(process.cwd(), "exports");
  await fs.mkdir(outDir, { recursive: true });

  const [batches, orders] = await Promise.all([
    prisma.inventoryBatch.findMany({
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: {
        expiryDate: "asc",
      },
    }),
    prisma.order.findMany({
      include: {
        customer: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    }),
  ]);

  const inventoryCsv = inventoryToCsv(
    batches.map((row) => ({
      sku: row.product.sku,
      product: row.product.name,
      batchNo: row.batchNo,
      expiryDate: row.expiryDate.toISOString().slice(0, 10),
      quantity: row.quantity,
      mrp: Number(row.mrp),
      salePrice: Number(row.salePrice),
      purchasePrice: Number(row.purchasePrice),
      warehouse: row.warehouse.name,
    })),
  );

  const orderXlsx = ordersToXlsx(
    orders.map((row) => ({
      orderNo: row.orderNo,
      date: row.placedAt.toISOString().slice(0, 10),
      status: row.status,
      paymentStatus: row.paymentStatus,
      paymentMethod: row.paymentMethod,
      paymentReference: row.paymentReference ?? "",
      total: Number(row.total),
      customer: row.customer.name,
    })),
  );

  await fs.writeFile(path.join(outDir, "inventory-report.csv"), inventoryCsv, "utf8");
  await fs.writeFile(path.join(outDir, "orders-report.xlsx"), orderXlsx);

  console.log(`Reports exported to ${outDir}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
