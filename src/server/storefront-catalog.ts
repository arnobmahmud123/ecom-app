import { searchPublishedMedicineCatalog } from "@/lib/catalog/search";
import { prisma } from "@/lib/prisma";
import { catalogItemMatchesCategorySlug, getCategoryClassifierInputFromCatalogItem } from "@/server/storefront-taxonomy";
import { getProductBySlug, searchProducts, type ProductSearchFilters } from "@/server/queries";

const PLACEHOLDER_IMAGE_URL = "/images/medicine-placeholder.svg";

export type StorefrontCardItem = {
  id: string | null;
  slug: string;
  name: string;
  strength: string | null;
  salePrice: string;
  mrp: string;
  stock: number;
  genericName: string;
  prescriptionRequired: boolean;
  imageUrl: string | null;
  referenceOnly: boolean;
};

export type StorefrontProductDetail = {
  sourceKind: "legacy" | "catalog";
  id: string;
  orderableProductId: string | null;
  slug: string;
  name: string;
  category: { name: string };
  brand: { name: string };
  generic: { name: string };
  company: { name: string };
  sku: string;
  strength: string | null;
  dosageForm: string | null;
  packSize: string | null;
  description: string | null;
  indications: string | null;
  pharmacology: string | null;
  dosageAdministration: string | null;
  dosageDisclaimer: string | null;
  sideEffectsDisclaimer: string | null;
  contraindications: string | null;
  interactions: string | null;
  pregnancyLactation: string | null;
  precautionsWarnings: string | null;
  therapeuticClass: string | null;
  storageConditions: string | null;
  prescriptionRequired: boolean;
  salePrice: string;
  mrp: string;
  stock: number;
  primaryImage: string | null;
  productImages: Array<{ url: string }>;
  reviewStats: {
    averageRating: number;
    totalReviews: number;
    ratingBreakdown: Array<{ rating: number; count: number }>;
  };
  reviews: Array<{
    id: string;
    rating: number;
    title: string | null;
    comment: string;
    helpfulCount: number;
    verifiedPurchase: boolean;
    createdAt: Date;
    userName: string;
  }>;
  relatedProducts: StorefrontCardItem[];
  referenceOnly: boolean;
};

export type StorefrontCollectionDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  productCount: number;
  products: StorefrontCardItem[];
};

function uniqueImageUrls(urls: Array<string | null | undefined>) {
  return [...new Set(urls.filter((url): url is string => Boolean(url)))];
}

function selectPreferredImageUrls(
  catalogUrls: Array<string | null | undefined>,
  legacyUrls: Array<string | null | undefined> = [],
) {
  const realCatalogUrls = uniqueImageUrls(catalogUrls).filter((url) => url !== PLACEHOLDER_IMAGE_URL);
  if (realCatalogUrls.length) {
    return realCatalogUrls;
  }

  const realLegacyUrls = uniqueImageUrls(legacyUrls).filter((url) => url !== PLACEHOLDER_IMAGE_URL);
  if (realLegacyUrls.length) {
    return realLegacyUrls;
  }

  return uniqueImageUrls([...catalogUrls, ...legacyUrls]).slice(0, 1);
}

function mapLegacyCard(product: {
  id: string;
  slug: string;
  name: string;
  strength: string | null;
  salePrice: { toString(): string } | string | number;
  mrp: { toString(): string } | string | number;
  stock: number;
  prescriptionRequired: boolean;
  primaryImage: string | null;
  generic: { name: string };
}): StorefrontCardItem {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    strength: product.strength,
    salePrice: String(product.salePrice),
    mrp: String(product.mrp),
    stock: product.stock,
    genericName: product.generic.name,
    prescriptionRequired: product.prescriptionRequired,
    imageUrl: product.primaryImage,
    referenceOnly: false,
  };
}

function mapCatalogCard(medicine: {
  id: string;
  slug: string;
  canonicalName: string;
  strength: string | null;
  prescriptionRequired: boolean;
  generic: { name: string };
  price: { salePrice: { toString(): string } | null; mrp: { toString(): string } | null } | null;
  inventory: { onHand: number } | null;
  images: Array<{ imageUrl: string }>;
  legacyProductId: string | null;
}, linkedPrimaryImage?: string | null): StorefrontCardItem {
  const preferredImageUrl = selectPreferredImageUrls(
    medicine.images.map((image) => image.imageUrl),
    [linkedPrimaryImage],
  )[0] ?? null;

  return {
    id: medicine.legacyProductId,
    slug: medicine.slug,
    name: medicine.canonicalName,
    strength: medicine.strength,
    salePrice: medicine.price?.salePrice?.toString() ?? "0",
    mrp: medicine.price?.mrp?.toString() ?? "0",
    stock: medicine.inventory?.onHand ?? 0,
    genericName: medicine.generic.name,
    prescriptionRequired: medicine.prescriptionRequired,
    imageUrl: preferredImageUrl,
    referenceOnly: !medicine.legacyProductId,
  };
}

export async function searchStorefrontCatalogReferences(filters: ProductSearchFilters) {
  const result = await searchPublishedMedicineCatalog({
    q: filters.q,
    source: filters.source,
    bangladeshOnly: filters.bangladeshOnly,
    page: filters.page,
    pageSize: filters.pageSize,
  });

  const linkedLegacyIds = [...new Set(result.items.map((item) => item.legacyProductId).filter((value): value is string => Boolean(value)))];
  const linkedLegacyProducts = linkedLegacyIds.length
    ? await prisma.product.findMany({
        where: {
          id: {
            in: linkedLegacyIds,
          },
        },
        select: {
          id: true,
          productImages: {
            orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
            take: 1,
            select: {
              url: true,
            },
          },
        },
      })
    : [];
  const linkedLegacyImageMap = new Map(
    linkedLegacyProducts.map((product) => [product.id, product.productImages[0]?.url ?? null]),
  );

  return {
    ...result,
    products: result.items.map((item) => mapCatalogCard(item, item.legacyProductId ? linkedLegacyImageMap.get(item.legacyProductId) ?? null : null)),
  };
}

export async function searchStorefrontMedicines(filters: ProductSearchFilters) {
  const [legacy, catalog] = await Promise.all([
    searchProducts(filters),
    searchStorefrontCatalogReferences(filters),
  ]);

  const dedupedCatalogProducts = catalog.products.filter(
    (product) => !legacy.products.some((legacyProduct) => legacyProduct.id === product.id || legacyProduct.slug === product.slug),
  );

  return {
    legacy,
    catalog: {
      ...catalog,
      products: dedupedCatalogProducts,
      total: dedupedCatalogProducts.length,
      totalPages: Math.max(1, Math.ceil(dedupedCatalogProducts.length / Math.max(1, catalog.pageSize))),
    },
  };
}

export async function getStorefrontProductBySlug(slug: string): Promise<StorefrontProductDetail | null> {
  const legacyProduct = await getProductBySlug(slug);
  if (legacyProduct) {
    return {
      sourceKind: "legacy",
      id: legacyProduct.id,
      orderableProductId: legacyProduct.id,
      slug: legacyProduct.slug,
      name: legacyProduct.name,
      category: { name: legacyProduct.category.name },
      brand: { name: legacyProduct.brand.name },
      generic: { name: legacyProduct.generic.name },
      company: { name: legacyProduct.company.name },
      sku: legacyProduct.sku,
      strength: legacyProduct.strength,
      dosageForm: legacyProduct.dosageForm,
      packSize: legacyProduct.packSize,
      description: legacyProduct.description,
      indications: legacyProduct.indications,
      pharmacology: legacyProduct.pharmacology,
      dosageAdministration: legacyProduct.dosageAdministration,
      dosageDisclaimer: legacyProduct.dosageDisclaimer,
      sideEffectsDisclaimer: legacyProduct.sideEffectsDisclaimer,
      contraindications: legacyProduct.contraindications,
      interactions: legacyProduct.interactions,
      pregnancyLactation: legacyProduct.pregnancyLactation,
      precautionsWarnings: legacyProduct.precautionsWarnings,
      therapeuticClass: legacyProduct.therapeuticClass,
      storageConditions: legacyProduct.storageConditions,
      prescriptionRequired: legacyProduct.prescriptionRequired,
      salePrice: legacyProduct.salePrice.toString(),
      mrp: legacyProduct.mrp.toString(),
      stock: legacyProduct.stock,
      primaryImage: legacyProduct.primaryImage,
      productImages: legacyProduct.productImages.map((item) => ({ url: item.url })),
      reviewStats: legacyProduct.reviewStats,
      reviews: legacyProduct.reviews,
      relatedProducts: legacyProduct.relatedProducts.map(mapLegacyCard),
      referenceOnly: false,
    };
  }

  const medicine = await prisma.medicineCatalog.findFirst({
    where: {
      slug,
      publishedAt: {
        not: null,
      },
    },
    include: {
      manufacturer: true,
      generic: true,
      brand: true,
      price: true,
      inventory: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!medicine) {
    return null;
  }

  const linkedProduct = medicine.legacyProductId
    ? await prisma.product.findUnique({
        where: {
          id: medicine.legacyProductId,
        },
        include: {
          batches: {
            select: {
              quantity: true,
              expiryDate: true,
            },
          },
          productImages: {
            orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
          },
        },
      })
    : null;

  const [relatedMedicines, linkedReviews] = await Promise.all([
    prisma.medicineCatalog.findMany({
      where: {
        id: {
          not: medicine.id,
        },
        publishedAt: {
          not: null,
        },
        OR: [{ genericId: medicine.genericId }, { manufacturerId: medicine.manufacturerId }],
      },
      take: 6,
      include: {
        generic: true,
        price: true,
        inventory: true,
        images: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          take: 1,
        },
      },
      orderBy: [{ publishedAt: "desc" }],
    }),
    linkedProduct
      ? prisma.productReview.findMany({
          where: {
            productId: linkedProduct.id,
            isPublished: true,
          },
          include: {
            user: {
              select: {
                name: true,
              },
            },
          },
          orderBy: [{ helpfulCount: "desc" }, { createdAt: "desc" }],
          take: 24,
        })
      : Promise.resolve([]),
  ]);

  const totalReviews = linkedReviews.length;
  const averageRating = totalReviews > 0 ? linkedReviews.reduce((total, item) => total + item.rating, 0) / totalReviews : 0;
  const ratingBreakdown = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: linkedReviews.filter((item) => item.rating === rating).length,
  }));

  const linkedStock = linkedProduct?.batches.reduce((acc, batch) => acc + batch.quantity, 0) ?? 0;
  const productImages = selectPreferredImageUrls(
    medicine.images.map((image) => image.imageUrl),
    linkedProduct?.productImages.map((image) => image.url) ?? [],
  ).map((url) => ({ url }));

  return {
    sourceKind: "catalog",
    id: medicine.id,
    orderableProductId: linkedProduct?.id ?? medicine.legacyProductId ?? null,
    slug: medicine.slug,
    name: medicine.canonicalName,
    category: { name: medicine.prescriptionRequired ? "Prescription Medicine" : "Published Catalog" },
    brand: { name: medicine.brand?.name ?? medicine.canonicalName },
    generic: { name: medicine.generic.name },
    company: { name: medicine.manufacturer.name },
    sku: medicine.inventory?.sku ?? linkedProduct?.sku ?? "CATALOG-REFERENCE",
    strength: medicine.strength,
    dosageForm: medicine.dosageForm,
    packSize: medicine.packSize,
    description: medicine.description,
    indications: medicine.indications,
    pharmacology: medicine.pharmacology,
    dosageAdministration: medicine.dosageAdministration,
    dosageDisclaimer: null,
    sideEffectsDisclaimer: null,
    contraindications: medicine.contraindications,
    interactions: medicine.interactions,
    pregnancyLactation: medicine.pregnancyLactation,
    precautionsWarnings: medicine.precautionsWarnings,
    therapeuticClass: medicine.therapeuticClass,
    storageConditions: medicine.storageConditions,
    prescriptionRequired: medicine.prescriptionRequired,
    salePrice: medicine.price?.salePrice?.toString() ?? linkedProduct?.salePrice.toString() ?? "0",
    mrp: medicine.price?.mrp?.toString() ?? linkedProduct?.mrp.toString() ?? "0",
    stock: medicine.inventory?.onHand ?? linkedStock,
    primaryImage: productImages[0]?.url ?? null,
    productImages,
    reviewStats: {
      averageRating,
      totalReviews,
      ratingBreakdown,
    },
    reviews: linkedReviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      helpfulCount: review.helpfulCount,
      verifiedPurchase: review.verifiedPurchase,
      createdAt: review.createdAt,
      userName: review.user.name ?? "Verified Customer",
    })),
    relatedProducts: relatedMedicines.map((medicine) => mapCatalogCard(medicine)),
    referenceOnly: !linkedProduct && !medicine.legacyProductId,
  };
}

export async function getStorefrontCategoryBySlug(slug: string): Promise<StorefrontCollectionDetail | null> {
  const category = await prisma.category.findUnique({
    where: {
      slug,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
    },
  });

  if (!category) {
    return null;
  }

  const catalogItems = await prisma.medicineCatalog.findMany({
    where: {
      publishedAt: {
        not: null,
      },
    },
    include: {
      generic: true,
      price: true,
      inventory: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        take: 1,
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  const publishedLinkedIds = [...new Set(catalogItems.map((item) => item.legacyProductId).filter((value): value is string => Boolean(value)))];
  const matchingCatalogItems = catalogItems.filter((item) =>
    catalogItemMatchesCategorySlug(getCategoryClassifierInputFromCatalogItem(item), slug),
  );

  const matchingLinkedLegacyIds = [
    ...new Set(matchingCatalogItems.map((item) => item.legacyProductId).filter((value): value is string => Boolean(value))),
  ];

  const [linkedLegacyProducts, fallbackLegacyProducts] = await Promise.all([
    matchingLinkedLegacyIds.length
      ? prisma.product.findMany({
          where: {
            id: {
              in: matchingLinkedLegacyIds,
            },
            isActive: true,
          },
          include: {
            generic: true,
            batches: {
              select: {
                quantity: true,
              },
            },
            productImages: {
              orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
              take: 1,
            },
          },
        })
      : Promise.resolve([]),
    prisma.product.findMany({
      where: {
        categoryId: category.id,
        isActive: true,
        ...(publishedLinkedIds.length
          ? {
              id: {
                notIn: publishedLinkedIds,
              },
            }
          : {}),
      },
      include: {
        generic: true,
        batches: {
          select: {
            quantity: true,
          },
        },
        productImages: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
          take: 1,
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    }),
  ]);

  const linkedLegacyProductMap = new Map(linkedLegacyProducts.map((product) => [product.id, product]));
  const orderedMatchingProducts = matchingCatalogItems.map((item) => {
    const linkedProduct = item.legacyProductId ? linkedLegacyProductMap.get(item.legacyProductId) : null;
    if (linkedProduct) {
      return mapLegacyCard({
        ...linkedProduct,
        stock: linkedProduct.batches.reduce((acc, batch) => acc + batch.quantity, 0),
        primaryImage: linkedProduct.productImages[0]?.url ?? null,
      });
    }

    return mapCatalogCard(item);
  });

  const fallbackLegacyCards = fallbackLegacyProducts.map((product) =>
    mapLegacyCard({
      ...product,
      stock: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      primaryImage: product.productImages[0]?.url ?? null,
    }),
  );

  return {
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
    productCount: orderedMatchingProducts.length + fallbackLegacyCards.length,
    products: [...orderedMatchingProducts, ...fallbackLegacyCards],
  };
}
