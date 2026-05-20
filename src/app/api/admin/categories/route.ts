import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { finalizeNamedEntityInput, namedEntitySchema } from "@/lib/validators/catalog";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const items = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });

  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = namedEntitySchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const data = finalizeNamedEntityInput(parsed.data);
  const item = await prisma.category.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description,
      imageUrl: data.imageUrl,
      isActive: data.isActive,
    },
  });

  return NextResponse.json(item, { status: 201 });
}
