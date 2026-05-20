import { NextRequest, NextResponse } from "next/server";
import slugify from "slugify";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { namedEntitySchema } from "@/lib/validators/catalog";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;
  const parsed = namedEntitySchema.partial().safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const item = await prisma.category.update({
    where: { id },
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug ?? (parsed.data.name ? slugify(parsed.data.name, { lower: true, strict: true, trim: true }) : undefined),
      description: parsed.data.description,
      imageUrl: parsed.data.imageUrl,
      isActive: parsed.data.isActive,
    },
  });

  return NextResponse.json(item);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;
  await prisma.category.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
