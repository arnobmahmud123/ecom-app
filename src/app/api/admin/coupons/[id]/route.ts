import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { couponInputSchema, finalizeCouponInput } from "@/lib/validators/catalog";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;

  const parsed = couponInputSchema.partial().safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const data = {
    ...parsed.data,
    ...(parsed.data.code || parsed.data.startsAt || parsed.data.endsAt ? finalizeCouponInput({
      code: parsed.data.code ?? "TEMP",
      type: parsed.data.type ?? "FIXED",
      value: parsed.data.value ?? 1,
      minOrderAmount: parsed.data.minOrderAmount,
      maxDiscount: parsed.data.maxDiscount,
      startsAt: parsed.data.startsAt ?? new Date().toISOString(),
      endsAt: parsed.data.endsAt ?? new Date().toISOString(),
      usageLimit: parsed.data.usageLimit,
      isActive: parsed.data.isActive,
    }) : {}),
  };

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      ...(parsed.data.code ? { code: data.code } : {}),
      ...(parsed.data.type ? { type: parsed.data.type } : {}),
      ...(typeof parsed.data.value !== "undefined" ? { value: parsed.data.value } : {}),
      ...(typeof parsed.data.minOrderAmount !== "undefined" ? { minOrderAmount: parsed.data.minOrderAmount } : {}),
      ...(typeof parsed.data.maxDiscount !== "undefined" ? { maxDiscount: parsed.data.maxDiscount } : {}),
      ...(parsed.data.startsAt ? { startsAt: data.startsAt } : {}),
      ...(parsed.data.endsAt ? { endsAt: data.endsAt } : {}),
      ...(typeof parsed.data.usageLimit !== "undefined" ? { usageLimit: parsed.data.usageLimit } : {}),
      ...(typeof parsed.data.isActive !== "undefined" ? { isActive: parsed.data.isActive } : {}),
    },
  });

  return NextResponse.json(coupon);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;
  await prisma.coupon.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
