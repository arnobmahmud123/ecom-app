import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { productInputSchema } from "@/lib/validators/product";

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const q = req.nextUrl.searchParams.get("q") ?? "";
  const page = Number(req.nextUrl.searchParams.get("page") ?? "1");
  const pageSize = Number(req.nextUrl.searchParams.get("pageSize") ?? "20");
  const skip = Math.max(0, (page - 1) * pageSize);

  const where = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { sku: { contains: q, mode: "insensitive" as const } },
            { generic: { name: { contains: q, mode: "insensitive" as const } } },
            { company: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        category: true,
        generic: true,
        brand: true,
        company: true,
      },
      orderBy: { updatedAt: "desc" },
      skip,
      take: pageSize,
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize,
    items,
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const payload = await req.json();
  const parsed = productInputSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const product = await prisma.product.create({
    data: {
      ...parsed.data,
      mrp: parsed.data.mrp,
      salePrice: parsed.data.salePrice,
    },
  });

  return NextResponse.json(product, { status: 201 });
}
