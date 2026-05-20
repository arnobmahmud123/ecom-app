import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { bannerInputSchema, finalizeBannerInput } from "@/lib/validators/catalog";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const banners = await prisma.banner.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return NextResponse.json(banners);
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = bannerInputSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const data = finalizeBannerInput(parsed.data);
  const banner = await prisma.banner.create({
    data,
  });

  return NextResponse.json(banner, { status: 201 });
}
