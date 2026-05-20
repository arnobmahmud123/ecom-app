import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { reviewImageCandidate, submitImageCandidate } from "@/lib/images/workflow";
import { prisma } from "@/lib/prisma";
import { imageCandidateSchema, imageReviewSchema } from "@/lib/validators/image";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const rows = await prisma.imageCandidate.findMany({
    include: {
      product: true,
      reviewedBy: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 200,
  });

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = imageCandidateSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const created = await submitImageCandidate(parsed.data);

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = imageReviewSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const reviewed = await reviewImageCandidate({
    ...parsed.data,
    reviewerId: guard.user.id,
  });

  return NextResponse.json(reviewed);
}
