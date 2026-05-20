import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const updateOrderStatusSchema = z.object({
  orderId: z.string().cuid(),
  status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
});

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const orders = await prisma.order.findMany({
    include: {
      customer: true,
      items: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 200,
  });

  return NextResponse.json(orders);
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = updateOrderStatusSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const order = await prisma.order.update({
    where: {
      id: parsed.data.orderId,
    },
    data: {
      status: parsed.data.status,
      paymentStatus: parsed.data.paymentStatus,
      paymentVerifiedAt: parsed.data.paymentStatus === "PAID" ? new Date() : parsed.data.paymentStatus ? null : undefined,
      deliveredAt: parsed.data.status === "DELIVERED" ? new Date() : null,
    },
  });

  return NextResponse.json(order);
}
