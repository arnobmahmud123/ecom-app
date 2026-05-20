import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { productContentReviewSchema } from "@/lib/validators/import";

function compactText(value?: string | null) {
  return value
    ?.replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim() || null;
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ productId: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { productId } = await context.params;
  const parsed = productContentReviewSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const indications = compactText(parsed.data.indications);
  const notes = compactText(parsed.data.notes);
  const status = parsed.data.status;

  const existing = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      slug: true,
      name: true,
      indications: true,
      contentReviewStatus: true,
      contentReviewQueuedAt: true,
      contentReviewNotes: true,
    },
  });

  if (!existing) {
    return NextResponse.json({ message: "Product not found" }, { status: 404 });
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      indications,
      contentReviewStatus: status,
      contentReviewNotes: notes,
      contentReviewReason: status === "PENDING" && !indications ? "Missing indications from official source import." : null,
      contentReviewQueuedAt: status === "PENDING" ? existing.contentReviewQueuedAt ?? new Date() : null,
      contentReviewedAt: status === "REVIEWED" ? new Date() : null,
      contentReviewedById: status === "REVIEWED" ? guard.user.id : null,
    },
    select: {
      id: true,
      slug: true,
      contentReviewStatus: true,
      indications: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      entityType: "PRODUCT_CONTENT_REVIEW",
      entityId: productId,
      action: "UPDATE",
      actorId: guard.user.id,
      oldData: {
        indications: existing.indications,
        contentReviewStatus: existing.contentReviewStatus,
        contentReviewNotes: existing.contentReviewNotes,
      },
      newData: {
        indications: updated.indications,
        contentReviewStatus: updated.contentReviewStatus,
        contentReviewNotes: notes,
      },
    },
  });

  return NextResponse.json(updated);
}
