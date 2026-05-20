import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { prescriptionReviewSchema } from "@/lib/validators/catalog";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await context.params;
  const parsed = prescriptionReviewSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const updated = await prisma.prescriptionSubmission.update({
    where: { id },
    data: {
      status: parsed.data.status,
      pharmacistNote: parsed.data.pharmacistNote || null,
      reviewedById: guard.user.id,
      reviewedAt: new Date(),
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
  });

  return NextResponse.json(updated);
}
