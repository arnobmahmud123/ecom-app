import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { bannerInputSchema, finalizeBannerInput } from "@/lib/validators/catalog";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;
  const parsed = bannerInputSchema.partial().safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const data = finalizeBannerInput({
    title: parsed.data.title ?? "Banner",
    subtitle: parsed.data.subtitle,
    imageUrl: parsed.data.imageUrl,
    href: parsed.data.href,
    position: parsed.data.position ?? "HOME_HERO",
    isActive: parsed.data.isActive,
    startAt: parsed.data.startAt,
    endAt: parsed.data.endAt,
  });

  const banner = await prisma.banner.update({
    where: { id },
    data: {
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      ...(typeof parsed.data.subtitle !== "undefined" ? { subtitle: parsed.data.subtitle } : {}),
      ...(typeof parsed.data.imageUrl !== "undefined" ? { imageUrl: parsed.data.imageUrl } : {}),
      ...(typeof parsed.data.href !== "undefined" ? { href: parsed.data.href } : {}),
      ...(parsed.data.position ? { position: parsed.data.position } : {}),
      ...(typeof parsed.data.isActive !== "undefined" ? { isActive: parsed.data.isActive } : {}),
      ...(typeof parsed.data.startAt !== "undefined" ? { startAt: data.startAt } : {}),
      ...(typeof parsed.data.endAt !== "undefined" ? { endAt: data.endAt } : {}),
    },
  });

  return NextResponse.json(banner);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const { id } = await params;
  await prisma.banner.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
