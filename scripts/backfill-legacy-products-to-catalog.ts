import pLimit from "p-limit";
import slugify from "slugify";

import { prisma } from "@/lib/prisma";
import {
  buildMedicineCanonicalName,
  buildMedicineSearchDocument,
  makeNormalizedIdentity,
  normalizeCatalogText,
} from "@/lib/catalog/normalize";

type Args = Record<string, string>;

type ExistingCatalogEntry = {
  id: string;
  duplicateKey: string;
  legacyProductId: string | null;
  slug: string;
  imageUrls: Set<string>;
};

type ManufacturerEntry = {
  id: string;
  name: string;
  normalizedName: string;
};

type GenericEntry = {
  id: string;
  name: string;
  normalizedName: string;
};

type BrandEntry = {
  id: string;
  key: string;
};

type Plan =
  | {
      kind: "create";
      productId: string;
      medicineId?: string;
      duplicateKey: string;
      slug: string;
      manufacturerId: string;
      genericId: string;
      brandId: string | null;
      canonicalName: string;
      normalizedBrandName: string;
      normalizedGenericName: string;
      normalizedStrength: string;
      normalizedDosageForm: string;
      normalizedManufacturerName: string;
      brandName: string;
      genericName: string;
      manufacturerName: string;
      strength: string | null;
      dosageForm: string | null;
      packSize: string | null;
      description: string | null;
      indications: string | null;
      pharmacology: string | null;
      dosageAdministration: string | null;
      contraindications: string | null;
      interactions: string | null;
      pregnancyLactation: string | null;
      precautionsWarnings: string | null;
      therapeuticClass: string | null;
      storageConditions: string | null;
      prescriptionRequired: boolean;
      type: "OTC" | "PRESCRIPTION";
      searchDocument: string;
      price: {
        mrp: unknown;
        salePrice: unknown;
      };
      inventory: {
        sku: string;
        barcode: string | null;
        onHand: number;
        reserved: number;
        reorderThreshold: number;
        stockStatus: string;
      };
      images: Array<{ imageUrl: string; altText: string | null; isPrimary: boolean }>;
    }
  | {
      kind: "link";
      productId: string;
      medicineId: string;
      duplicateKey: string;
      price: {
        mrp: unknown;
        salePrice: unknown;
      };
      inventory: {
        sku: string;
        barcode: string | null;
        onHand: number;
        reserved: number;
        reorderThreshold: number;
        stockStatus: string;
      };
      images: Array<{ imageUrl: string; altText: string | null; isPrimary: boolean }>;
    }
  | {
      kind: "skip";
      productId: string;
      duplicateKey: string;
      reason: string;
    };

function parseArgs() {
  return process.argv.slice(2).reduce((acc, arg) => {
    if (!arg.startsWith("--")) return acc;
    const [key, rawValue] = arg.slice(2).split("=");
    acc[key] = rawValue ?? "true";
    return acc;
  }, {} as Args);
}

function toUniqueSlug(base: string, usedSlugs: Set<string>, fallbackPrefix: string) {
  const normalizedBase = slugify(base, {
    lower: true,
    strict: true,
    trim: true,
  });
  const seed = normalizedBase || `${fallbackPrefix}-${usedSlugs.size + 1}`;
  let candidate = seed;
  let suffix = 2;

  while (usedSlugs.has(candidate)) {
    candidate = `${seed}-${suffix}`;
    suffix += 1;
  }

  usedSlugs.add(candidate);
  return candidate;
}

function makeBrandKey(normalizedName: string, manufacturerId: string | null) {
  return `${normalizedName}::${manufacturerId ?? "null"}`;
}

function summarizeInventory(
  batches: Array<{
    quantity: number;
    reservedQty: number;
    expiryDate: Date;
  }>,
  reorderThreshold: number,
) {
  const now = new Date();
  let onHand = 0;
  let reserved = 0;

  for (const batch of batches) {
    if (batch.expiryDate <= now) {
      continue;
    }

    onHand += Math.max(batch.quantity, 0);
    reserved += Math.max(batch.reservedQty, 0);
  }

  return {
    onHand,
    reserved,
    stockStatus: onHand > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
    reorderThreshold,
  };
}

async function seedManufacturers(usedSlugs: Set<string>) {
  const [companies, existing] = await Promise.all([
    prisma.company.findMany({
      select: {
        name: true,
        country: true,
      },
    }),
    prisma.medicineManufacturer.findMany({
      select: {
        id: true,
        name: true,
        normalizedName: true,
        slug: true,
      },
    }),
  ]);

  for (const row of existing) {
    usedSlugs.add(row.slug);
  }

  const existingMap = new Map(existing.map((row) => [row.normalizedName, row]));
  const createRows = companies
    .map((company) => ({
      name: company.name,
      country: company.country ?? "Bangladesh",
      normalizedName: normalizeCatalogText(company.name),
    }))
    .filter((company) => company.normalizedName && !existingMap.has(company.normalizedName))
    .map((company) => ({
      ...company,
      slug: toUniqueSlug(company.name, usedSlugs, "manufacturer"),
    }));

  if (createRows.length) {
    await prisma.medicineManufacturer.createMany({
      data: createRows,
      skipDuplicates: true,
    });
  }

  const all = await prisma.medicineManufacturer.findMany({
    select: {
      id: true,
      name: true,
      normalizedName: true,
      slug: true,
    },
  });

  return new Map(all.map((row) => [row.normalizedName, { id: row.id, name: row.name, normalizedName: row.normalizedName }]));
}

async function seedGenerics(usedSlugs: Set<string>) {
  const [generics, existing] = await Promise.all([
    prisma.generic.findMany({
      select: {
        name: true,
        description: true,
      },
    }),
    prisma.medicineGeneric.findMany({
      select: {
        id: true,
        name: true,
        normalizedName: true,
        slug: true,
      },
    }),
  ]);

  for (const row of existing) {
    usedSlugs.add(row.slug);
  }

  const existingMap = new Map(existing.map((row) => [row.normalizedName, row]));
  const createRows = generics
    .map((generic) => ({
      name: generic.name,
      description: generic.description ?? null,
      normalizedName: normalizeCatalogText(generic.name),
    }))
    .filter((generic) => generic.normalizedName && !existingMap.has(generic.normalizedName))
    .map((generic) => ({
      ...generic,
      slug: toUniqueSlug(generic.name, usedSlugs, "generic"),
    }));

  if (createRows.length) {
    await prisma.medicineGeneric.createMany({
      data: createRows,
      skipDuplicates: true,
    });
  }

  const all = await prisma.medicineGeneric.findMany({
    select: {
      id: true,
      name: true,
      normalizedName: true,
      slug: true,
    },
  });

  return new Map(all.map((row) => [row.normalizedName, { id: row.id, name: row.name, normalizedName: row.normalizedName }]));
}

async function seedBrands(
  products: Array<{
    name: string;
    company: { name: string };
    generic: { name: string };
  }>,
  manufacturerMap: Map<string, ManufacturerEntry>,
  genericMap: Map<string, GenericEntry>,
  usedSlugs: Set<string>,
) {
  const existing = await prisma.medicineBrand.findMany({
    select: {
      id: true,
      normalizedName: true,
      manufacturerId: true,
      slug: true,
    },
  });

  for (const row of existing) {
    usedSlugs.add(row.slug);
  }

  const existingKeys = new Set(existing.map((row) => makeBrandKey(row.normalizedName, row.manufacturerId)));
  const createRows: Array<{
    name: string;
    slug: string;
    normalizedName: string;
    manufacturerId: string;
    genericId: string;
  }> = [];

  const seenToCreate = new Set<string>();

  for (const product of products) {
    const manufacturer = manufacturerMap.get(normalizeCatalogText(product.company.name));
    const generic = genericMap.get(normalizeCatalogText(product.generic.name));
    const normalizedName = normalizeCatalogText(product.name);

    if (!manufacturer || !generic || !normalizedName) {
      continue;
    }

    const key = makeBrandKey(normalizedName, manufacturer.id);
    if (existingKeys.has(key) || seenToCreate.has(key)) {
      continue;
    }

    seenToCreate.add(key);
    createRows.push({
      name: product.name,
      slug: toUniqueSlug(`${product.name}-${manufacturer.name}`, usedSlugs, "brand"),
      normalizedName,
      manufacturerId: manufacturer.id,
      genericId: generic.id,
    });
  }

  if (createRows.length) {
    await prisma.medicineBrand.createMany({
      data: createRows,
      skipDuplicates: true,
    });
  }

  const all = await prisma.medicineBrand.findMany({
    select: {
      id: true,
      normalizedName: true,
      manufacturerId: true,
    },
  });

  return new Map(all.map((row) => [makeBrandKey(row.normalizedName, row.manufacturerId), { id: row.id, key: makeBrandKey(row.normalizedName, row.manufacturerId) }]));
}

async function main() {
  const args = parseArgs();
  const limit = Math.max(1, Number(args.limit ?? "5000"));
  const concurrency = Math.max(1, Math.min(Number(args.concurrency ?? "8"), 12));
  const dryRun = args.dryRun === "true" || args["dry-run"] === "true";

  const [products, existingCatalog] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ createdAt: "asc" }],
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        barcode: true,
        strength: true,
        dosageForm: true,
        packSize: true,
        description: true,
        indications: true,
        pharmacology: true,
        dosageAdministration: true,
        contraindications: true,
        interactions: true,
        pregnancyLactation: true,
        precautionsWarnings: true,
        therapeuticClass: true,
        storageConditions: true,
        prescriptionRequired: true,
        type: true,
        mrp: true,
        salePrice: true,
        reorderThreshold: true,
        generic: {
          select: {
            name: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
        productImages: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: {
            url: true,
            altText: true,
            isPrimary: true,
          },
        },
        batches: {
          select: {
            quantity: true,
            reservedQty: true,
            expiryDate: true,
          },
        },
      },
    }),
    prisma.medicineCatalog.findMany({
      select: {
        id: true,
        duplicateKey: true,
        legacyProductId: true,
        slug: true,
        images: {
          select: {
            imageUrl: true,
          },
        },
      },
    }),
  ]);

  const usedSlugs = new Set(existingCatalog.map((row) => row.slug));
  const manufacturerMap = await seedManufacturers(usedSlugs);
  const genericMap = await seedGenerics(usedSlugs);
  const brandMap = await seedBrands(products, manufacturerMap, genericMap, usedSlugs);

  const catalogByDuplicateKey = new Map<string, ExistingCatalogEntry>(
    existingCatalog.map((row) => [
      row.duplicateKey,
      {
        id: row.id,
        duplicateKey: row.duplicateKey,
        legacyProductId: row.legacyProductId,
        slug: row.slug,
        imageUrls: new Set(row.images.map((image) => image.imageUrl)),
      },
    ]),
  );

  const plans: Plan[] = [];
  let skippedConflicts = 0;

  for (const product of products) {
    const manufacturer = manufacturerMap.get(normalizeCatalogText(product.company.name));
    const generic = genericMap.get(normalizeCatalogText(product.generic.name));
    const brand = brandMap.get(makeBrandKey(normalizeCatalogText(product.name), manufacturer?.id ?? null));

    if (!manufacturer || !generic) {
      plans.push({
        kind: "skip",
        productId: product.id,
        duplicateKey: "missing-relations",
        reason: "Missing mapped manufacturer or generic.",
      });
      skippedConflicts += 1;
      continue;
    }

    const identity = makeNormalizedIdentity({
      brandName: product.name,
      genericName: product.generic.name,
      strength: product.strength,
      dosageForm: product.dosageForm,
      manufacturerName: product.company.name,
    });

    const inventorySummary = summarizeInventory(product.batches, product.reorderThreshold);
    const images = product.productImages.map((image) => ({
      imageUrl: image.url,
      altText: image.altText ?? product.name,
      isPrimary: image.isPrimary,
    }));
    const existing = catalogByDuplicateKey.get(identity.duplicateKey);

    if (existing) {
      if (existing.legacyProductId && existing.legacyProductId !== product.id) {
        plans.push({
          kind: "skip",
          productId: product.id,
          duplicateKey: identity.duplicateKey,
          reason: `Duplicate key already linked to legacy product ${existing.legacyProductId}.`,
        });
        skippedConflicts += 1;
        continue;
      }

      existing.legacyProductId = product.id;
      plans.push({
        kind: "link",
        productId: product.id,
        medicineId: existing.id,
        duplicateKey: identity.duplicateKey,
        price: {
          mrp: product.mrp,
          salePrice: product.salePrice,
        },
        inventory: {
          sku: product.sku,
          barcode: product.barcode,
          onHand: inventorySummary.onHand,
          reserved: inventorySummary.reserved,
          reorderThreshold: inventorySummary.reorderThreshold,
          stockStatus: inventorySummary.stockStatus,
        },
        images,
      });
      continue;
    }

    const canonicalName = buildMedicineCanonicalName({
      brandName: product.name,
      genericName: product.generic.name,
      strength: product.strength,
      dosageForm: product.dosageForm,
      manufacturerName: product.company.name,
    });
    const slug = toUniqueSlug(`${canonicalName} ${product.company.name}`, usedSlugs, "medicine");

    catalogByDuplicateKey.set(identity.duplicateKey, {
      id: `pending:${product.id}`,
      duplicateKey: identity.duplicateKey,
      legacyProductId: product.id,
      slug,
      imageUrls: new Set(images.map((image) => image.imageUrl)),
    });

    plans.push({
      kind: "create",
      productId: product.id,
      duplicateKey: identity.duplicateKey,
      slug,
      manufacturerId: manufacturer.id,
      genericId: generic.id,
      brandId: brand?.id ?? null,
      canonicalName,
      normalizedBrandName: identity.normalizedBrandName,
      normalizedGenericName: identity.normalizedGenericName,
      normalizedStrength: identity.normalizedStrength,
      normalizedDosageForm: identity.normalizedDosageForm,
      normalizedManufacturerName: identity.normalizedManufacturerName,
      brandName: product.name,
      genericName: product.generic.name,
      manufacturerName: product.company.name,
      strength: product.strength,
      dosageForm: product.dosageForm,
      packSize: product.packSize,
      description: product.description,
      indications: product.indications,
      pharmacology: product.pharmacology,
      dosageAdministration: product.dosageAdministration,
      contraindications: product.contraindications,
      interactions: product.interactions,
      pregnancyLactation: product.pregnancyLactation,
      precautionsWarnings: product.precautionsWarnings,
      therapeuticClass: product.therapeuticClass,
      storageConditions: product.storageConditions,
      prescriptionRequired: product.prescriptionRequired,
      type: product.type,
      searchDocument: buildMedicineSearchDocument([
        product.name,
        product.generic.name,
        product.company.name,
        product.strength,
        product.dosageForm,
        product.packSize,
        product.description,
        product.indications,
        product.pharmacology,
        product.therapeuticClass,
        product.prescriptionRequired,
      ]),
      price: {
        mrp: product.mrp,
        salePrice: product.salePrice,
      },
      inventory: {
        sku: product.sku,
        barcode: product.barcode,
        onHand: inventorySummary.onHand,
        reserved: inventorySummary.reserved,
        reorderThreshold: inventorySummary.reorderThreshold,
        stockStatus: inventorySummary.stockStatus,
      },
      images,
    });
  }

  if (dryRun) {
    const summary = plans.reduce(
      (acc, plan) => {
        acc[plan.kind] += 1;
        return acc;
      },
      {
        create: 0,
        link: 0,
        skip: 0,
      } as Record<Plan["kind"], number>,
    );

    console.log(
      JSON.stringify(
        {
          dryRun,
          limit,
          summary,
          skippedConflicts,
        },
        null,
        2,
      ),
    );
    return;
  }

  const limiter = pLimit(concurrency);
  let created = 0;
  let linked = 0;
  let skipped = 0;
  let imagesAdded = 0;

  await Promise.all(
    plans.map((plan, index) =>
      limiter(async () => {
        if (plan.kind === "skip") {
          skipped += 1;
          return;
        }

        await prisma.$transaction(async (tx) => {
          let medicineId = plan.kind === "link" ? plan.medicineId : "";
          let existingImageUrls = new Set<string>();

          if (plan.kind === "link") {
            const catalog = await tx.medicineCatalog.findUniqueOrThrow({
              where: {
                id: plan.medicineId,
              },
              select: {
                legacyProductId: true,
                images: {
                  select: {
                    imageUrl: true,
                  },
                },
              },
            });

            if (!catalog.legacyProductId) {
              await tx.medicineCatalog.update({
                where: {
                  id: plan.medicineId,
                },
                data: {
                  legacyProductId: plan.productId,
                },
              });
            }

            existingImageUrls = new Set(catalog.images.map((image) => image.imageUrl));
          } else {
            const medicine = await tx.medicineCatalog.create({
              data: {
                manufacturerId: plan.manufacturerId,
                genericId: plan.genericId,
                brandId: plan.brandId,
                legacyProductId: plan.productId,
                canonicalName: plan.canonicalName,
                slug: plan.slug,
                duplicateKey: plan.duplicateKey,
                normalizedBrandName: plan.normalizedBrandName,
                normalizedGenericName: plan.normalizedGenericName,
                normalizedStrength: plan.normalizedStrength || null,
                normalizedDosageForm: plan.normalizedDosageForm || null,
                normalizedManufacturerName: plan.normalizedManufacturerName,
                strength: plan.strength,
                dosageForm: plan.dosageForm,
                packSize: plan.packSize,
                description: plan.description,
                indications: plan.indications,
                pharmacology: plan.pharmacology,
                dosageAdministration: plan.dosageAdministration,
                contraindications: plan.contraindications,
                interactions: plan.interactions,
                pregnancyLactation: plan.pregnancyLactation,
                precautionsWarnings: plan.precautionsWarnings,
                therapeuticClass: plan.therapeuticClass,
                storageConditions: plan.storageConditions,
                prescriptionRequired: plan.prescriptionRequired,
                type: plan.type,
                searchDocument: plan.searchDocument,
                lastSourceSyncedAt: new Date(),
                publishedAt: new Date(),
              },
              select: {
                id: true,
              },
            });

            medicineId = medicine.id;
          }

          await tx.medicinePrice.upsert({
            where: {
              medicineId,
            },
            update: {
              currency: "BDT",
              mrp: plan.price.mrp as never,
              salePrice: plan.price.salePrice as never,
              priceSource: "LEGACY_PRODUCT",
              effectiveAt: new Date(),
            },
            create: {
              medicineId,
              currency: "BDT",
              mrp: plan.price.mrp as never,
              salePrice: plan.price.salePrice as never,
              priceSource: "LEGACY_PRODUCT",
              effectiveAt: new Date(),
            },
          });

          await tx.medicineInventory.upsert({
            where: {
              medicineId,
            },
            update: {
              sku: plan.inventory.sku,
              barcode: plan.inventory.barcode,
              onHand: plan.inventory.onHand,
              reserved: plan.inventory.reserved,
              reorderThreshold: plan.inventory.reorderThreshold,
              stockStatus: plan.inventory.stockStatus,
            },
            create: {
              medicineId,
              sku: plan.inventory.sku,
              barcode: plan.inventory.barcode,
              onHand: plan.inventory.onHand,
              reserved: plan.inventory.reserved,
              reorderThreshold: plan.inventory.reorderThreshold,
              stockStatus: plan.inventory.stockStatus,
            },
          });

          const imageRows = plan.images.filter((image) => image.imageUrl && !existingImageUrls.has(image.imageUrl));
          if (imageRows.length) {
            await tx.medicineImage.createMany({
              data: imageRows.map((image) => ({
                medicineId,
                imageUrl: image.imageUrl,
                sourceUrl: `legacy-product://product/${plan.productId}`,
                altText: image.altText,
                isPrimary: image.isPrimary,
                isFallback: false,
                approvedAt: new Date(),
              })),
            });
            imagesAdded += imageRows.length;
          }
        });

        if (plan.kind === "create") {
          created += 1;
        } else {
          linked += 1;
        }

        if ((index + 1) % 250 === 0) {
          console.log(
            JSON.stringify(
              {
                processed: index + 1,
                total: plans.length,
                created,
                linked,
                skipped,
                imagesAdded,
              },
              null,
              2,
            ),
          );
        }
      }),
    ),
  );

  console.log(
    JSON.stringify(
      {
        limit,
        created,
        linked,
        skipped,
        skippedConflicts,
        imagesAdded,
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
