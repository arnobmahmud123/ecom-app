import { isStorefrontSafeMedicineImageUrl } from "@/lib/images/medicine-image";
import { prisma } from "@/lib/prisma";

const PLACEHOLDER_IMAGE_URL = "/images/medicine-placeholder.svg";
const WAIT_MS = 250;
const supportedSources = ["ACI", "INCEPTA", "DRUG_INTL", "ACME"] as const;

type SupportedSource = (typeof supportedSources)[number];
type ImportedImageRecord = {
  imageUrl?: string | null;
  imageUrls?: string[] | null;
};

type ManufacturersModuleShape = {
  fetchAciProduct: (url: string) => Promise<ImportedImageRecord>;
  fetchInceptaProduct: (url: string) => Promise<ImportedImageRecord>;
  fetchDrugInternationalProduct: (url: string) => Promise<ImportedImageRecord>;
  fetchAcmeProduct: (url: string) => Promise<ImportedImageRecord>;
};

async function getSourceFetchers() {
  const rawModule = await import("@/lib/import/adapters/bangladesh-manufacturers");
  const manufacturerExports = ((rawModule as { default?: ManufacturersModuleShape }).default ??
    (rawModule as unknown as ManufacturersModuleShape)) as ManufacturersModuleShape;

  return {
    ACI: manufacturerExports.fetchAciProduct,
    INCEPTA: manufacturerExports.fetchInceptaProduct,
    DRUG_INTL: manufacturerExports.fetchDrugInternationalProduct,
    ACME: manufacturerExports.fetchAcmeProduct,
  } satisfies Record<SupportedSource, (url: string) => Promise<ImportedImageRecord>>;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function uniqueImageUrls(values: Array<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value && isStorefrontSafeMedicineImageUrl(value))))];
}

function detectSupportedSource(sourceUrl?: string | null, explicitSource?: string | null): SupportedSource | null {
  const direct = supportedSources.find((source) => source === explicitSource);
  if (direct) return direct;
  if (!sourceUrl) return null;
  if (sourceUrl.includes("acipharma.net")) return "ACI";
  if (sourceUrl.includes("inceptapharma.com")) return "INCEPTA";
  if (sourceUrl.includes("drug-international.com")) return "DRUG_INTL";
  if (sourceUrl.includes("acmeglobal.com")) return "ACME";
  return null;
}

async function replaceMedicineImages(medicineId: string, canonicalName: string, imageUrls: string[]) {
  const existingImages = await prisma.medicineImage.findMany({
    where: {
      medicineId,
      imageUrl: {
        in: imageUrls,
      },
    },
    select: {
      id: true,
      imageUrl: true,
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.medicineImage.updateMany({
      where: {
        medicineId,
      },
      data: {
        isPrimary: false,
      },
    });

    for (const [index, imageUrl] of imageUrls.entries()) {
      const existing = existingImages.find((item) => item.imageUrl === imageUrl);
      if (existing) {
        await tx.medicineImage.update({
          where: { id: existing.id },
          data: {
            imageUrl,
            sourceUrl: imageUrl,
            altText: `${canonicalName} product image`,
            isPrimary: index === 0,
            isFallback: false,
            approvedAt: new Date(),
          },
        });
      } else {
        await tx.medicineImage.create({
          data: {
            medicineId,
            imageUrl,
            sourceUrl: imageUrl,
            altText: `${canonicalName} product image`,
            isPrimary: index === 0,
            isFallback: false,
            approvedAt: new Date(),
          },
        });
      }
    }

    await tx.medicineImage.deleteMany({
      where: {
        medicineId,
        imageUrl: PLACEHOLDER_IMAGE_URL,
      },
    });
  });
}

async function replaceProductImages(productId: string, productName: string, imageUrls: string[]) {
  const existingImages = await prisma.productImage.findMany({
    where: {
      productId,
      url: {
        in: imageUrls,
      },
    },
    select: {
      id: true,
      url: true,
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.productImage.updateMany({
      where: {
        productId,
      },
      data: {
        isPrimary: false,
      },
    });

    for (const [index, imageUrl] of imageUrls.entries()) {
      const existing = existingImages.find((item) => item.url === imageUrl);
      if (existing) {
        await tx.productImage.update({
          where: { id: existing.id },
          data: {
            url: imageUrl,
            altText: `${productName} product image`,
            isPrimary: index === 0,
            approvedAt: new Date(),
          },
        });
      } else {
        await tx.productImage.create({
          data: {
            productId,
            url: imageUrl,
            altText: `${productName} product image`,
            isPrimary: index === 0,
            approvedAt: new Date(),
          },
        });
      }
    }

    await tx.productImage.deleteMany({
      where: {
        productId,
        url: PLACEHOLDER_IMAGE_URL,
      },
    });
  });
}

async function syncCatalogImagesFromLegacy() {
  const medicines = await prisma.medicineCatalog.findMany({
    where: {
      publishedAt: {
        not: null,
      },
      legacyProductId: {
        not: null,
      },
      images: {
        some: {
          imageUrl: PLACEHOLDER_IMAGE_URL,
        },
      },
    },
    select: {
      id: true,
      canonicalName: true,
      legacyProductId: true,
    },
  });

  const legacyProductIds = medicines.map((medicine) => medicine.legacyProductId).filter((value): value is string => Boolean(value));
  const legacyImages = legacyProductIds.length
    ? await prisma.productImage.findMany({
        where: {
          productId: {
            in: legacyProductIds,
          },
          url: {
            not: PLACEHOLDER_IMAGE_URL,
          },
        },
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: {
          productId: true,
          url: true,
        },
      })
    : [];

  const legacyImageMap = new Map<string, string[]>();
  for (const image of legacyImages) {
    const current = legacyImageMap.get(image.productId) ?? [];
    current.push(image.url);
    legacyImageMap.set(image.productId, current);
  }

  let synced = 0;
  for (const medicine of medicines) {
    if (!medicine.legacyProductId) continue;
    const imageUrls = uniqueImageUrls(legacyImageMap.get(medicine.legacyProductId) ?? []);
    if (!imageUrls.length) continue;

    await replaceMedicineImages(medicine.id, medicine.canonicalName, imageUrls);
    synced += 1;
  }

  return synced;
}

async function repairManufacturerPlaceholders() {
  const sourceFetchers = await getSourceFetchers();
  const placeholderProducts = await prisma.product.findMany({
    where: {
      isActive: true,
      sourceUrl: {
        not: null,
      },
      productImages: {
        some: {
          url: PLACEHOLDER_IMAGE_URL,
        },
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      sourceUrl: true,
    },
    orderBy: {
      slug: "asc",
    },
  });

  const placeholderMedicines = await prisma.medicineCatalog.findMany({
    where: {
      publishedAt: {
        not: null,
      },
      images: {
        some: {
          imageUrl: PLACEHOLDER_IMAGE_URL,
        },
      },
      fieldSources: {
        some: {
          source: {
            in: [...supportedSources],
          },
        },
      },
    },
    select: {
      id: true,
      canonicalName: true,
      legacyProductId: true,
      fieldSources: {
        where: {
          source: {
            in: [...supportedSources],
          },
        },
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
        select: {
          source: true,
          sourceUrl: true,
        },
      },
    },
    orderBy: {
      slug: "asc",
    },
  });

  let repairedProducts = 0;
  let repairedMedicines = 0;
  let deactivatedBrokenProducts = 0;
  const errors: Array<{ scope: string; id: string; error: string }> = [];

  for (const product of placeholderProducts) {
    const source = detectSupportedSource(product.sourceUrl);
    if (!source) continue;

    if (source === "ACME" && /^Warning:/i.test(product.name)) {
      await prisma.product.update({
        where: { id: product.id },
        data: { isActive: false },
      });

      await prisma.medicineCatalog.updateMany({
        where: {
          legacyProductId: product.id,
        },
        data: {
          publishedAt: null,
        },
      });

      deactivatedBrokenProducts += 1;
      continue;
    }

    try {
      const record = await sourceFetchers[source](product.sourceUrl!);
      const imageUrls = uniqueImageUrls([record.imageUrl, ...(record.imageUrls ?? [])]);
      if (!imageUrls.length) continue;

      await replaceProductImages(product.id, product.name, imageUrls);

      const linkedMedicine = await prisma.medicineCatalog.findUnique({
        where: {
          legacyProductId: product.id,
        },
        select: {
          id: true,
          canonicalName: true,
        },
      });

      if (linkedMedicine) {
        await replaceMedicineImages(linkedMedicine.id, linkedMedicine.canonicalName, imageUrls);
      }

      repairedProducts += 1;
      await wait(WAIT_MS);
    } catch (error) {
      errors.push({
        scope: "product",
        id: product.slug,
        error: error instanceof Error ? error.message : "Unknown repair error",
      });
    }
  }

  for (const medicine of placeholderMedicines) {
    const primaryFieldSource = medicine.fieldSources.find((item) => detectSupportedSource(item.sourceUrl, item.source));
    if (!primaryFieldSource) continue;

    const source = detectSupportedSource(primaryFieldSource.sourceUrl, primaryFieldSource.source);
    if (!source) continue;

    try {
      const record = await sourceFetchers[source](primaryFieldSource.sourceUrl);
      const imageUrls = uniqueImageUrls([record.imageUrl, ...(record.imageUrls ?? [])]);
      if (!imageUrls.length) continue;

      await replaceMedicineImages(medicine.id, medicine.canonicalName, imageUrls);

      if (medicine.legacyProductId) {
        await replaceProductImages(medicine.legacyProductId, medicine.canonicalName, imageUrls);
      }

      repairedMedicines += 1;
      await wait(WAIT_MS);
    } catch (error) {
      errors.push({
        scope: "medicine",
        id: medicine.id,
        error: error instanceof Error ? error.message : "Unknown repair error",
      });
    }
  }

  return {
    repairedProducts,
    repairedMedicines,
    deactivatedBrokenProducts,
    errors,
  };
}

async function main() {
  const syncedCatalogImages = await syncCatalogImagesFromLegacy();
  const repaired = await repairManufacturerPlaceholders();

  const [legacyPlaceholderCount, catalogPlaceholderCount] = await Promise.all([
    prisma.product.count({
      where: {
        isActive: true,
        productImages: {
          some: {
            url: PLACEHOLDER_IMAGE_URL,
          },
        },
      },
    }),
    prisma.medicineCatalog.count({
      where: {
        publishedAt: {
          not: null,
        },
        images: {
          some: {
            imageUrl: PLACEHOLDER_IMAGE_URL,
          },
        },
      },
    }),
  ]);

  console.log(
    JSON.stringify(
      {
        syncedCatalogImages,
        ...repaired,
        remaining: {
          legacyPlaceholderCount,
          catalogPlaceholderCount,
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
