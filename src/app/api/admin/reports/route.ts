import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { inventoryToCsv, ordersToXlsx } from "@/lib/reports/export";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const type = req.nextUrl.searchParams.get("type");
  const format = req.nextUrl.searchParams.get("format");

  if (type === "inventory" && format === "csv") {
    const rows = await prisma.inventoryBatch.findMany({
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: [{ expiryDate: "asc" }, { createdAt: "desc" }],
    });

    const csv = inventoryToCsv(
      rows.map((row) => ({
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

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": "attachment; filename=inventory-report.csv",
      },
    });
  }

  if (type === "orders" && format === "xlsx") {
    const rows = await prisma.order.findMany({
      include: {
        customer: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const file = ordersToXlsx(
      rows.map((row) => ({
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

    return new NextResponse(file, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=orders-report.xlsx",
      },
    });
  }

  return NextResponse.json({ message: "Unsupported report type/format" }, { status: 400 });
}
