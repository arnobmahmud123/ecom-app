import { prisma } from "@/lib/prisma";
export { isStorefrontSafeMedicineImageUrl, medicineImageFallback, resolveStorefrontMedicineImage } from "@/lib/images/medicine-image";

export async function submitImageCandidate(input: {
  productId?: string | null;
  sourceUrl: string;
  sourcePageUrl?: string | null;
  attribution?: string | null;
  licenseType: "UNKNOWN" | "MANUFACTURER" | "CREATIVE_COMMONS" | "PUBLIC_DOMAIN" | "OTHER";
  reviewNotes?: string | null;
}) {
  return prisma.imageCandidate.create({
    data: {
      productId: input.productId ?? null,
      sourceUrl: input.sourceUrl,
      sourcePageUrl: input.sourcePageUrl ?? null,
      attribution: input.attribution ?? null,
      licenseType: input.licenseType,
      status: "PENDING",
      reviewNotes: input.reviewNotes ?? null,
    },
  });
}

export async function reviewImageCandidate(input: {
  candidateId: string;
  status: "APPROVED" | "REJECTED";
  reviewNotes?: string | null;
  reviewerId?: string;
  productId?: string | null;
  makePrimary?: boolean;
}) {
  const candidate = await prisma.imageCandidate.findUnique({
    where: { id: input.candidateId },
  });

  if (!candidate) {
    throw new Error("Image candidate not found");
  }

  const reviewed = await prisma.imageCandidate.update({
    where: { id: input.candidateId },
    data: {
      status: input.status,
      reviewNotes: input.reviewNotes ?? candidate.reviewNotes,
      reviewedById: input.reviewerId,
      reviewedAt: new Date(),
      productId: input.productId ?? candidate.productId,
    },
  });

  if (reviewed.status === "APPROVED" && (input.productId ?? candidate.productId)) {
    const productId = input.productId ?? candidate.productId!;

    if (input.makePrimary ?? true) {
      await prisma.productImage.updateMany({
        where: { productId },
        data: { isPrimary: false },
      });
    }

    await prisma.productImage.upsert({
      where: {
        imageCandidateId: reviewed.id,
      },
      update: {
        productId,
        url: reviewed.sourceUrl,
        altText: "Approved medicine image",
        isPrimary: input.makePrimary ?? true,
        approvedAt: new Date(),
        approvedById: input.reviewerId,
      },
      create: {
        productId,
        imageCandidateId: reviewed.id,
        url: reviewed.sourceUrl,
        altText: "Approved medicine image",
        isPrimary: input.makePrimary ?? true,
        approvedAt: new Date(),
        approvedById: input.reviewerId,
      },
    });
  }

  return reviewed;
}
