import type { ImportSource } from "@prisma/client";

import { resolveBangladeshCategoryTarget } from "@/lib/import/bangladesh-category";
import { prisma } from "@/lib/prisma";

const KNOWN_FALSE_ACI_URLS = [
  "https://www.acipharma.net/products/teviral-0",
  "https://www.acipharma.net/products/tazosyn-2",
  "https://www.acipharma.net/products/probis-plus-2",
  "https://www.acipharma.net/products/probis-2",
  "https://www.acipharma.net/products/pivacain-l-0",
  "https://www.acipharma.net/products/oxycort-hfa-4",
  "https://www.acipharma.net/products/contova-0",
  "https://www.acipharma.net/products/clonium-0",
  "https://www.acipharma.net/products/cerox-a-1",
] as const;
const STAGING_FAILURE_STATUSES = ["PENDING_REVIEW", "DUPLICATE"] as const;
const RENATA_EXCLUDED_TERMS = [
  "ifc",
  "bolus",
  "broiler",
  "poultry",
  "cattle",
  "livestock",
  "growout",
  "aqua",
  "aquaculture",
  "feed",
  "veterinary",
  "vaccine",
] as const;
const DEFAULT_TASKS = ["aci", "beximco", "renata"] as const;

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

function buildRenataHaystack(input: {
  name: string;
  genericName?: string | null;
  therapeuticClass?: string | null;
  dosageForm?: string | null;
  packSize?: string | null;
  searchKeywords?: string | null;
}) {
  return [
    input.name,
    input.genericName,
    input.therapeuticClass,
    input.dosageForm,
    input.packSize,
    input.searchKeywords,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function isSuspiciousRenataProduct(input: Parameters<typeof buildRenataHaystack>[0]) {
  const haystack = buildRenataHaystack(input);
  return RENATA_EXCLUDED_TERMS.some((term) => haystack.includes(term));
}

async function ensureCategoryCache() {
  const categories = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  return {
    bySlug: new Map(categories.map((category) => [category.slug, category.id])),
    byName: new Map(categories.map((category) => [category.name, category.id])),
  };
}

async function ensureCategoryId(
  target: ReturnType<typeof resolveBangladeshCategoryTarget>,
  categoryCache: Awaited<ReturnType<typeof ensureCategoryCache>>,
) {
  const existingId = categoryCache.bySlug.get(target.slug) ?? categoryCache.byName.get(target.name);
  if (existingId) return existingId;

  const existingCategory = await prisma.category.findFirst({
    where: {
      OR: [{ slug: target.slug }, { name: target.name }],
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  if (existingCategory) {
    categoryCache.bySlug.set(existingCategory.slug, existingCategory.id);
    categoryCache.byName.set(existingCategory.name, existingCategory.id);
    categoryCache.bySlug.set(target.slug, existingCategory.id);
    categoryCache.byName.set(target.name, existingCategory.id);
    return existingCategory.id;
  }

  const category = await prisma.category.upsert({
    where: {
      slug: target.slug,
    },
    update: {
      name: target.name,
      description: target.description,
      isActive: true,
    },
    create: {
      name: target.name,
      slug: target.slug,
      description: target.description,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  categoryCache.bySlug.set(category.slug, category.id);
  categoryCache.byName.set(category.name, category.id);
  return category.id;
}

async function rejectFalseAciDiscoveries(adminId: string | null) {
  const now = new Date();
  const result = await prisma.importStagingRecord.updateMany({
    where: {
      source: "ACI",
      status: {
        in: [...STAGING_FAILURE_STATUSES],
      },
      sourceUrl: {
        in: [...KNOWN_FALSE_ACI_URLS],
      },
    },
    data: {
      status: "REJECTED",
      reviewNotes: "False ACI discovery slug truncated at decimal strength; excluded from queue.",
      reviewedAt: now,
      reviewedById: adminId,
    },
  });

  return result.count;
}

async function normalizeBeximcoCategories() {
  const categoryCache = await ensureCategoryCache();
  const products = await prisma.product.findMany({
    where: {
      sourceSyncs: {
        some: {
          source: "BEXIMCO",
        },
      },
    },
    select: {
      id: true,
      name: true,
      indications: true,
      therapeuticClass: true,
      dosageForm: true,
      categoryId: true,
      generic: {
        select: {
          name: true,
        },
      },
    },
  });

  let updated = 0;

  for (const product of products) {
    const target = resolveBangladeshCategoryTarget({
      brandName: product.name,
      genericName: product.generic.name,
      indications: product.indications ?? undefined,
      therapeuticClass: product.therapeuticClass ?? undefined,
      dosageForm: product.dosageForm ?? undefined,
    });
    const categoryId = await ensureCategoryId(target, categoryCache);

    if (categoryId === product.categoryId) continue;

    await prisma.product.update({
      where: {
        id: product.id,
      },
      data: {
        categoryId,
      },
    });
    updated += 1;
  }

  return updated;
}

async function flagSuspiciousRenataProducts(adminId: string | null) {
  const now = new Date();
  const products = await prisma.product.findMany({
    where: {
      sourceSyncs: {
        some: {
          source: "RENATA",
        },
      },
    },
    select: {
      id: true,
      name: true,
      dosageForm: true,
      packSize: true,
      therapeuticClass: true,
      searchKeywords: true,
      generic: {
        select: {
          name: true,
        },
      },
    },
  });

  const suspiciousIds = products
    .filter((product) =>
      isSuspiciousRenataProduct({
        name: product.name,
        genericName: product.generic.name,
        therapeuticClass: product.therapeuticClass,
        dosageForm: product.dosageForm,
        packSize: product.packSize,
        searchKeywords: product.searchKeywords,
      }),
    )
    .map((product) => product.id);

  if (!suspiciousIds.length) return 0;

  const result = await prisma.product.updateMany({
    where: {
      id: {
        in: suspiciousIds,
      },
    },
    data: {
      isActive: false,
      contentReviewStatus: "PENDING",
      contentReviewReason: "Potential non-human or veterinary Renata product requires manual review.",
      contentReviewNotes: adminId ? `Flagged by cleanup script via admin ${adminId}.` : "Flagged by cleanup script.",
      contentReviewQueuedAt: now,
      contentReviewedAt: null,
    },
  });

  return result.count;
}

async function getSourceCatalogCount(source: ImportSource) {
  return prisma.product.count({
    where: {
      sourceSyncs: {
        some: {
          source,
        },
      },
    },
  });
}

async function main() {
  const args = parseArgs();
  const tasks = (args.tasks ?? DEFAULT_TASKS.join(","))
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter((value): value is (typeof DEFAULT_TASKS)[number] =>
      DEFAULT_TASKS.includes(value as (typeof DEFAULT_TASKS)[number]),
    );

  const admin = await prisma.user.findFirst({
    where: {
      role: "ADMIN",
    },
    select: {
      id: true,
    },
  });

  const summary = {
    aciRejectedFalse404s: 0,
    beximcoCategoryUpdates: 0,
    renataFlaggedProducts: 0,
  };

  if (tasks.includes("aci")) {
    summary.aciRejectedFalse404s = await rejectFalseAciDiscoveries(admin?.id ?? null);
  }

  if (tasks.includes("beximco")) {
    summary.beximcoCategoryUpdates = await normalizeBeximcoCategories();
  }

  if (tasks.includes("renata")) {
    summary.renataFlaggedProducts = await flagSuspiciousRenataProducts(admin?.id ?? null);
  }

  const [aciRemainingFailures, beximcoCatalogCount, renataCatalogCount] = await Promise.all([
    prisma.importStagingRecord.count({
      where: {
        source: "ACI",
        status: {
          in: [...STAGING_FAILURE_STATUSES],
        },
      },
    }),
    getSourceCatalogCount("BEXIMCO"),
    getSourceCatalogCount("RENATA"),
  ]);

  console.log(
    JSON.stringify(
      {
        tasks,
        summary,
        health: {
          aciRemainingFailures,
          beximcoCatalogCount,
          renataCatalogCount,
        },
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
