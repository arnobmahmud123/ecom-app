import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { supplierInputSchema } from "@/lib/validators/catalog";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const suppliers = await prisma.supplier.findMany({
    orderBy: {
      name: "asc",
    },
  });

  return NextResponse.json(suppliers);
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = supplierInputSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const supplier = await prisma.supplier.create({
    data: parsed.data,
  });

  return NextResponse.json(supplier, { status: 201 });
}
