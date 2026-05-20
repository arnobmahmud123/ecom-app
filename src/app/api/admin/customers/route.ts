import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const customers = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
    },
    include: {
      orders: true,
      addresses: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json(customers);
}
