import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { couponInputSchema, finalizeCouponInput } from "@/lib/validators/catalog";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const coupons = await prisma.coupon.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json(coupons);
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = couponInputSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const data = finalizeCouponInput(parsed.data);
  const coupon = await prisma.coupon.create({
    data,
  });

  return NextResponse.json(coupon, { status: 201 });
}
