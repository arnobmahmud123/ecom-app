import { prisma } from "@/lib/prisma";
import type { CommonsCandidate } from "@/lib/images/commons";

export async function assignApprovedExternalImage(input: {
  productId: string;
  altText: string;
  candidate: CommonsCandidate;
  reviewerId?: string | null;
  makePrimary?: boolean;
}) {
  const { productId, altText, candidate, reviewerId, makePrimary = true } = input;

  const candidatePayload = {
    productId,
    sourceUrl: candidate.imageUrl,
    sourcePageUrl: candidate.pageUrl || null,
    attribution: [candidate.artist, candidate.credit].filter(Boolean).join(" | ") || null,
    licenseType: candidate.licenseType,
    status: "APPROVED" as const,
    reviewedById: reviewerId ?? null,
    reviewedAt: new Date(),
    reviewNotes: `Approved from Wikimedia Commons (${candidate.license || candidate.usageTerms}).`,
  };

  const existingCandidate = await prisma.imageCandidate.findFirst({
    where: {
      productId,
      sourceUrl: candidate.imageUrl,
    },
    select: {
      id: true,
    },
  });

  const imageCandidate = existingCandidate
    ? await prisma.imageCandidate.update({
        where: { id: existingCandidate.id },
        data: candidatePayload,
      })
    : await prisma.imageCandidate.create({
        data: candidatePayload,
      });

  if (makePrimary) {
    await prisma.productImage.updateMany({
      where: {
        productId,
      },
      data: {
        isPrimary: false,
      },
    });
  }

  const existingImage = await prisma.productImage.findFirst({
    where: {
      OR: [
        { imageCandidateId: imageCandidate.id },
        {
          productId,
          url: candidate.imageUrl,
        },
      ],
    },
    select: {
      id: true,
    },
  });

  if (existingImage) {
    return prisma.productImage.update({
      where: { id: existingImage.id },
      data: {
        productId,
        imageCandidateId: imageCandidate.id,
        url: candidate.imageUrl,
        altText,
        isPrimary: makePrimary,
        approvedAt: new Date(),
        approvedById: reviewerId ?? null,
      },
    });
  }

  return prisma.productImage.create({
    data: {
      productId,
      imageCandidateId: imageCandidate.id,
      url: candidate.imageUrl,
      altText,
      isPrimary: makePrimary,
      approvedAt: new Date(),
      approvedById: reviewerId ?? null,
    },
  });
}
