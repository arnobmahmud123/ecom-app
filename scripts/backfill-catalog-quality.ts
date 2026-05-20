import { prisma } from "@/lib/prisma";

const PLACEHOLDER_IMAGE_URL = "/images/medicine-placeholder.svg";

function compactText(value?: string | null) {
  return value
    ?.replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/â€¢/g, "•")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim() || null;
}

function firstSentence(value?: string | null, fallbackLength = 220) {
  const clean = compactText(value);
  if (!clean) return null;

  const sentenceMatch = clean.match(/^(.{40,}?[.!?])(?:\s|$)/);
  if (sentenceMatch?.[1]) {
    return sentenceMatch[1].trim();
  }

  return clean.length > fallbackLength ? `${clean.slice(0, fallbackLength).trim()}...` : clean;
}

function looksWeakDescription(value?: string | null) {
  const clean = compactText(value);
  if (!clean) return true;

  return clean.length < 80 || clean.includes("font-family") || clean.includes("\\");
}

function buildDescription(input: {
  name: string;
  strength?: string | null;
  dosageForm?: string | null;
  genericName?: string | null;
  companyName?: string | null;
  therapeuticClass?: string | null;
  indications?: string | null;
  pharmacology?: string | null;
  dosageAdministration?: string | null;
  packSize?: string | null;
  storageConditions?: string | null;
}) {
  const lines: string[] = [];

  const productLead = [
    input.name,
    compactText(input.strength),
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const companyName = compactText(input.companyName);
  const dosageForm = compactText(input.dosageForm)?.toLowerCase();
  const genericName = compactText(input.genericName);
  const therapeuticClass = compactText(input.therapeuticClass);
  const packSize = compactText(input.packSize);
  const storageConditions = compactText(input.storageConditions);

  if (productLead || genericName || companyName) {
    const introParts = [
      productLead || input.name,
      dosageForm ? `is a ${dosageForm}` : "is a medicine",
      genericName ? `containing ${genericName}` : null,
      companyName ? `marketed by ${companyName}` : null,
    ].filter(Boolean);

    lines.push(`${introParts.join(" ")}.`);
  }

  if (therapeuticClass) {
    lines.push(`Therapeutic class: ${therapeuticClass}.`);
  }

  const indicationSummary = firstSentence(input.indications);
  if (indicationSummary) {
    lines.push(`Listed indications: ${indicationSummary}`);
  }

  const pharmacologySummary = firstSentence(input.pharmacology);
  if (pharmacologySummary) {
    lines.push(`Pharmacology summary: ${pharmacologySummary}`);
  }

  const dosageSummary = firstSentence(input.dosageAdministration);
  if (dosageSummary) {
    lines.push(`Dosage and administration summary: ${dosageSummary}`);
  }

  if (packSize) {
    lines.push(`Pack information: ${packSize}.`);
  }

  if (storageConditions) {
    lines.push(`Storage guidance: ${storageConditions}.`);
  }

  return compactText(lines.join("\n\n"));
}

async function ensurePlaceholderImage(productId: string, reviewerId?: string | null) {
  const existingCandidate = await prisma.imageCandidate.findFirst({
    where: {
      productId,
      sourceUrl: PLACEHOLDER_IMAGE_URL,
    },
    select: {
      id: true,
    },
  });

  const candidate = existingCandidate
    ? await prisma.imageCandidate.update({
        where: { id: existingCandidate.id },
        data: {
          status: "APPROVED",
          attribution: "Local medicine placeholder asset pending approved product photo.",
          licenseType: "OTHER",
          reviewNotes: "Approved local placeholder for products without a sourced image yet.",
          reviewedAt: new Date(),
          reviewedById: reviewerId ?? null,
        },
      })
    : await prisma.imageCandidate.create({
        data: {
          productId,
          sourceUrl: PLACEHOLDER_IMAGE_URL,
          attribution: "Local medicine placeholder asset pending approved product photo.",
          licenseType: "OTHER",
          status: "APPROVED",
          reviewNotes: "Approved local placeholder for products without a sourced image yet.",
          reviewedAt: new Date(),
          reviewedById: reviewerId ?? null,
        },
      });

  const existingImage = await prisma.productImage.findFirst({
    where: {
      OR: [{ productId, url: PLACEHOLDER_IMAGE_URL }, { imageCandidateId: candidate.id }],
    },
    select: {
      id: true,
    },
  });

  if (existingImage) {
    await prisma.productImage.update({
      where: { id: existingImage.id },
      data: {
        imageCandidateId: candidate.id,
        url: PLACEHOLDER_IMAGE_URL,
        altText: "Medicine placeholder image",
        isPrimary: true,
        approvedAt: new Date(),
        approvedById: reviewerId ?? null,
      },
    });
    return;
  }

  await prisma.productImage.create({
    data: {
      productId,
      imageCandidateId: candidate.id,
      url: PLACEHOLDER_IMAGE_URL,
      altText: "Medicine placeholder image",
      isPrimary: true,
      approvedAt: new Date(),
      approvedById: reviewerId ?? null,
    },
  });
}

async function ensurePrimaryImage(input: {
  productId: string;
  images: Array<{ id: string; url: string; isPrimary: boolean }>;
}) {
  const currentPrimary = input.images.find((image) => image.isPrimary);
  if (currentPrimary) return false;

  const preferred =
    input.images.find((image) => image.url !== PLACEHOLDER_IMAGE_URL) ??
    input.images[0];

  if (!preferred) return false;

  await prisma.productImage.update({
    where: { id: preferred.id },
    data: { isPrimary: true },
  });

  return true;
}

async function main() {
  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true },
  });

  const products = await prisma.product.findMany({
    where: {
      OR: [
        { description: null },
        { description: "" },
        { productImages: { none: {} } },
        {
          AND: [
            { productImages: { some: {} } },
            { productImages: { none: { isPrimary: true } } },
          ],
        },
      ],
    },
    select: {
      id: true,
      name: true,
      strength: true,
      dosageForm: true,
      packSize: true,
      description: true,
      indications: true,
      pharmacology: true,
      dosageAdministration: true,
      therapeuticClass: true,
      storageConditions: true,
      company: { select: { name: true } },
      generic: { select: { name: true } },
      productImages: {
        select: { id: true, url: true, isPrimary: true },
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
    },
  });

  let descriptionUpdates = 0;
  let placeholderImages = 0;
  let primaryImageFixes = 0;

  for (const product of products) {
    if (looksWeakDescription(product.description)) {
      const generatedDescription = buildDescription({
        name: product.name,
        strength: product.strength,
        dosageForm: product.dosageForm,
        genericName: product.generic?.name,
        companyName: product.company?.name,
        therapeuticClass: product.therapeuticClass,
        indications: product.indications,
        pharmacology: product.pharmacology,
        dosageAdministration: product.dosageAdministration,
        packSize: product.packSize,
        storageConditions: product.storageConditions,
      });

      if (generatedDescription) {
        await prisma.product.update({
          where: { id: product.id },
          data: { description: generatedDescription },
        });
        descriptionUpdates += 1;
      }
    }

    if (!product.productImages.length) {
      await ensurePlaceholderImage(product.id, admin?.id ?? null);
      placeholderImages += 1;
      continue;
    }

    if (
      await ensurePrimaryImage({
        productId: product.id,
        images: product.productImages,
      })
    ) {
      primaryImageFixes += 1;
    }
  }

  console.log(
    JSON.stringify(
      {
        scanned: products.length,
        descriptionUpdates,
        placeholderImages,
        primaryImageFixes,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
