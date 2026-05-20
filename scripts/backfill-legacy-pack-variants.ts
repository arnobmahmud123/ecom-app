import slugify from "slugify";

import { prisma } from "@/lib/prisma";
import {
  buildMedicineCanonicalName,
  buildMedicineSearchDocument,
  makeNormalizedIdentity,
  normalizeCatalogText,
} from "@/lib/catalog/normalize";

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

function uniqueSlug(base: string, usedSlugs: Set<string>) {
  const seed =
    slugify(base, {
      lower: true,
      strict: true,
      trim: true,
    }) || `legacy-pack-${usedSlugs.size + 1}`;

  let candidate = seed;
  let suffix = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${seed}-${suffix}`;
    suffix += 1;
  }
  usedSlugs.add(candidate);
  return candidate;
}

async function main() {
  const args = parseArgs();
  const limit = Math.max(1, Number(args.limit ?? "50"));

  const unlinkedRows = (await prisma.$queryRaw`
    select p.id
    from "Product" p
    join "MedicineCatalog" mc on mc."legacyProductId" = p.id
    where p."packSize" is not null
      and coalesce(mc."packSize", '') <> coalesce(p."packSize", '')
    order by p."createdAt" asc
    limit ${limit}
  `) as Array<{ id: string }>;
  const productIds = unlinkedRows.map((row) => row.id);

  const [products, manufacturers, generics, brands, existingCatalog] = await Promise.all([
    prisma.product.findMany({
      where: {
        id: {
          in: productIds,
        },
      },
      orderBy: [{ createdAt: "asc" }],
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
    prisma.medicineManufacturer.findMany({
      select: {
        id: true,
        normalizedName: true,
      },
    }),
    prisma.medicineGeneric.findMany({
      select: {
        id: true,
        normalizedName: true,
      },
    }),
    prisma.medicineBrand.findMany({
      select: {
        id: true,
        normalizedName: true,
        manufacturerId: true,
      },
    }),
    prisma.medicineCatalog.findMany({
      select: {
        slug: true,
        duplicateKey: true,
      },
    }),
  ]);

  const manufacturerMap = new Map(manufacturers.map((row) => [row.normalizedName, row.id]));
  const genericMap = new Map(generics.map((row) => [row.normalizedName, row.id]));
  const brandMap = new Map(brands.map((row) => [`${row.normalizedName}::${row.manufacturerId ?? "null"}`, row.id]));
  const usedSlugs = new Set(existingCatalog.map((row) => row.slug));
  const usedDuplicateKeys = new Set(existingCatalog.map((row) => row.duplicateKey));

  const now = new Date();
  let created = 0;
  let skipped = 0;

  for (const product of products) {
    const manufacturerId = manufacturerMap.get(normalizeCatalogText(product.company.name));
    const genericId = genericMap.get(normalizeCatalogText(product.generic.name));
    const brandId = brandMap.get(`${normalizeCatalogText(product.name)}::${manufacturerId ?? "null"}`) ?? null;

    if (!manufacturerId || !genericId) {
      skipped += 1;
      continue;
    }

    const identity = makeNormalizedIdentity({
      brandName: product.name,
      genericName: product.generic.name,
      strength: product.strength,
      dosageForm: product.dosageForm,
      manufacturerName: product.company.name,
    });

    const variantSuffix = normalizeCatalogText(product.packSize) || normalizeCatalogText(product.sku) || product.id;
    const duplicateKey = `${identity.duplicateKey}::pack::${variantSuffix}`;
    if (usedDuplicateKeys.has(duplicateKey)) {
      skipped += 1;
      continue;
    }

    usedDuplicateKeys.add(duplicateKey);

    const canonicalName = buildMedicineCanonicalName({
      brandName: product.name,
      genericName: product.generic.name,
      strength: product.strength,
      dosageForm: product.dosageForm,
      manufacturerName: product.company.name,
    });

    const slug = uniqueSlug(product.slug || `${canonicalName}-${product.company.name}`, usedSlugs);

    const inventory = product.batches.reduce(
      (acc, batch) => {
        if (batch.expiryDate <= now) {
          return acc;
        }

        acc.onHand += Math.max(batch.quantity, 0);
        acc.reserved += Math.max(batch.reservedQty, 0);
        return acc;
      },
      {
        onHand: 0,
        reserved: 0,
      },
    );

    await prisma.$transaction(async (tx) => {
      const medicine = await tx.medicineCatalog.create({
        data: {
          manufacturerId,
          genericId,
          brandId,
          legacyProductId: null,
          canonicalName,
          slug,
          duplicateKey,
          normalizedBrandName: identity.normalizedBrandName,
          normalizedGenericName: identity.normalizedGenericName,
          normalizedStrength: identity.normalizedStrength || null,
          normalizedDosageForm: identity.normalizedDosageForm || null,
          normalizedManufacturerName: identity.normalizedManufacturerName,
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
            product.therapeuticClass,
            product.prescriptionRequired,
          ]),
          lastSourceSyncedAt: now,
          publishedAt: now,
        },
        select: {
          id: true,
        },
      });

      await tx.medicinePrice.create({
        data: {
          medicineId: medicine.id,
          currency: "BDT",
          mrp: product.mrp,
          salePrice: product.salePrice,
          priceSource: "LEGACY_PACK_VARIANT",
          effectiveAt: now,
        },
      });

      await tx.medicineInventory.create({
        data: {
          medicineId: medicine.id,
          sku: null,
          barcode: null,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
          reorderThreshold: product.reorderThreshold,
          stockStatus: inventory.onHand > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
        },
      });

      if (product.productImages.length) {
        await tx.medicineImage.createMany({
          data: product.productImages.map((image) => ({
            medicineId: medicine.id,
            imageUrl: image.url,
            sourceUrl: `legacy-product://variant/${product.id}`,
            altText: image.altText ?? product.name,
            isPrimary: image.isPrimary,
            isFallback: false,
            approvedAt: now,
          })),
        });
      }
    });

    created += 1;
  }

  console.log(
    JSON.stringify(
      {
        requested: limit,
        created,
        skipped,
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
