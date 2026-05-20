import fs from "node:fs/promises";
import path from "node:path";

import { prisma } from "@/lib/prisma";

const palette = [
  ["#0f766e", "#14b8a6"],
  ["#0f766e", "#22d3ee"],
  ["#065f46", "#10b981"],
  ["#166534", "#84cc16"],
  ["#1d4ed8", "#06b6d4"],
];

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toTitleLines(name: string) {
  const words = name.split(" ");
  if (words.length <= 2) return [name];

  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(" "), words.slice(half).join(" ")];
}

function makeMedicineCardSvg({
  name,
  strength,
  dosageForm,
  rx,
  colorA,
  colorB,
}: {
  name: string;
  strength?: string | null;
  dosageForm?: string | null;
  rx: boolean;
  colorA: string;
  colorB: string;
}) {
  const lines = toTitleLines(name).map((line) => escapeXml(line));
  const strengthText = escapeXml(strength ?? "Medicine");
  const dosageText = escapeXml(dosageForm ?? "Pharma");
  const badgeText = rx ? "Prescription" : "OTC";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900" role="img" aria-label="${escapeXml(name)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${colorA}"/>
      <stop offset="100%" stop-color="${colorB}"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000000" flood-opacity="0.2"/>
    </filter>
  </defs>
  <rect width="900" height="900" fill="url(#bg)"/>
  <circle cx="720" cy="170" r="160" fill="#ffffff" fill-opacity="0.14"/>
  <circle cx="160" cy="740" r="190" fill="#ffffff" fill-opacity="0.12"/>
  <g filter="url(#softShadow)">
    <rect x="120" y="160" width="660" height="580" rx="32" fill="#ffffff" fill-opacity="0.92"/>
  </g>
  <rect x="160" y="220" width="200" height="46" rx="23" fill="#e2e8f0"/>
  <text x="260" y="250" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" fill="#0f172a">${badgeText}</text>
  <text x="170" y="350" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="700" fill="#0f172a">${lines[0] ?? "Medicine"}</text>
  <text x="170" y="418" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="700" fill="#0f172a">${lines[1] ?? ""}</text>
  <text x="170" y="505" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="600" fill="#334155">${strengthText}</text>
  <text x="170" y="555" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="500" fill="#475569">${dosageText}</text>
  <rect x="160" y="610" width="580" height="3" fill="#cbd5e1"/>
  <text x="170" y="665" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#64748b">ShasthoCare BD • Verified Product Card</text>
</svg>`;
}

async function main() {
  const outputDir = path.join(process.cwd(), "public", "product-images");
  await fs.mkdir(outputDir, { recursive: true });

  const admin = await prisma.user.findFirst({
    where: {
      role: "ADMIN",
    },
    select: {
      id: true,
    },
  });

  const products = await prisma.product.findMany({
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      slug: true,
      name: true,
      strength: true,
      dosageForm: true,
      prescriptionRequired: true,
    },
  });

  let created = 0;
  let updated = 0;

  for (const [index, product] of products.entries()) {
    const [colorA, colorB] = palette[index % palette.length];
    const fileName = `${product.slug}.svg`;
    const filePath = path.join(outputDir, fileName);
    const imageUrl = `/product-images/${fileName}`;

    const svg = makeMedicineCardSvg({
      name: product.name,
      strength: product.strength,
      dosageForm: product.dosageForm,
      rx: product.prescriptionRequired,
      colorA,
      colorB,
    });

    await fs.writeFile(filePath, svg, "utf8");

    let primaryImage = await prisma.productImage.findFirst({
      where: {
        productId: product.id,
        url: imageUrl,
      },
      select: {
        id: true,
      },
    });

    if (primaryImage) {
      await prisma.productImage.update({
        where: {
          id: primaryImage.id,
        },
        data: {
          isPrimary: true,
          altText: `${product.name} ${product.strength ?? ""}`.trim(),
          approvedAt: new Date(),
          approvedById: admin?.id ?? null,
        },
      });
      updated += 1;
    } else {
      const createdImage = await prisma.productImage.create({
        data: {
          productId: product.id,
          url: imageUrl,
          altText: `${product.name} ${product.strength ?? ""}`.trim(),
          isPrimary: true,
          approvedAt: new Date(),
          approvedById: admin?.id ?? null,
        },
        select: {
          id: true,
        },
      });
      primaryImage = createdImage;
      created += 1;
    }

    await prisma.productImage.updateMany({
      where: {
        productId: product.id,
        id: {
          not: primaryImage.id,
        },
      },
      data: {
        isPrimary: false,
      },
    });

    const existingCandidate = await prisma.imageCandidate.findFirst({
      where: {
        productId: product.id,
        sourceUrl: imageUrl,
      },
      select: {
        id: true,
      },
    });

    if (!existingCandidate) {
      await prisma.imageCandidate.create({
        data: {
          productId: product.id,
          sourceUrl: imageUrl,
          sourcePageUrl: null,
          attribution: "Generated in-app product card",
          licenseType: "OTHER",
          status: "APPROVED",
          reviewedById: admin?.id ?? null,
          reviewedAt: new Date(),
          reviewNotes: "Auto-generated local image for product catalog coverage.",
        },
      });
    } else {
      await prisma.imageCandidate.update({
        where: { id: existingCandidate.id },
        data: {
          status: "APPROVED",
          reviewedById: admin?.id ?? null,
          reviewedAt: new Date(),
          reviewNotes: "Auto-generated local image for product catalog coverage.",
        },
      });
    }
  }

  console.log(`Backfill complete. Products processed: ${products.length}. Images created: ${created}, updated: ${updated}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
