import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const rows = await prisma.inventoryMovement.findMany({
    include: {
      product: true,
      warehouse: true,
      batch: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 500,
  });

  return NextResponse.json(rows);
}
