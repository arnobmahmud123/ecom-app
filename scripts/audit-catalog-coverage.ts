import fs from "node:fs/promises";
import path from "node:path";

import { prisma } from "@/lib/prisma";

function parseArgs() {
  return process.argv.slice(2).reduce(
    (acc, arg) => {
      if (!arg.startsWith("--")) return acc;
      const [key, rawValue] = arg.slice(2).split("=");
      acc[key] = rawValue ?? "true";
      return acc;
    },
    {} as Record<string, string>,
  );
}

async function main() {
  const args = parseArgs();
  const outputPath = args.output ? path.resolve(process.cwd(), args.output) : null;

  const [
    total,
    imageAnyCount,
    imageCount,
    descriptionCount,
    indicationsCount,
    dosageCount,
    therapeuticCount,
    sourceBreakdown,
    incompleteExamples,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { productImages: { some: {} } } }),
    prisma.product.count({ where: { productImages: { some: { isPrimary: true } } } }),
    prisma.product.count({ where: { description: { not: null } } }),
    prisma.product.count({ where: { indications: { not: null } } }),
    prisma.product.count({ where: { dosageAdministration: { not: null } } }),
    prisma.product.count({ where: { therapeuticClass: { not: null } } }),
    prisma.productSourceSync.groupBy({ by: ["source"], _count: { source: true } }),
    prisma.product.findMany({
      where: {
        OR: [
          { description: null },
          { indications: null },
          { productImages: { none: {} } },
        ],
      },
      select: {
        name: true,
        slug: true,
        description: true,
        indications: true,
        therapeuticClass: true,
        sourceUrl: true,
        company: { select: { name: true } },
        productImages: { select: { url: true }, take: 1 },
        sourceSyncs: { select: { source: true }, take: 3 },
      },
      take: 20,
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const report = {
    generatedAt: new Date().toISOString(),
    totals: {
      products: total,
      imagesAny: imageAnyCount,
      primaryImages: imageCount,
      descriptions: descriptionCount,
      indications: indicationsCount,
      dosageAdministration: dosageCount,
      therapeuticClass: therapeuticCount,
    },
    sourceBreakdown: sourceBreakdown.map((item) => ({
      source: item.source,
      count: item._count.source,
    })),
    incompleteExamples: incompleteExamples.map((item) => ({
      name: item.name,
      slug: item.slug,
      company: item.company.name,
      source: item.sourceSyncs.map((sync) => sync.source),
      hasImage: item.productImages.length > 0,
      hasDescription: Boolean(item.description),
      hasIndications: Boolean(item.indications),
      therapeuticClass: item.therapeuticClass,
      sourceUrl: item.sourceUrl,
    })),
  };

  if (outputPath) {
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  }

  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
