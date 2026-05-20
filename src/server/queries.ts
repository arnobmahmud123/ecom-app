import type { OrderStatus } from "@prisma/client";
import { endOfDay, addDays, startOfMonth, subDays } from "date-fns";
import { unstable_noStore as noStore } from "next/cache";

import {
  legacyBangladeshCatalogSources,
  bangladeshSourceLabels,
  focusedBangladeshSources,
  isLegacyBangladeshCatalogSource,
  type BangladeshImportSource,
} from "@/lib/import/bangladesh-sources";
import { manualPaymentMethodValues } from "@/lib/payments";
import { getPagination } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { getCategoryClassifierInputFromCatalogItem, getCategorySlugsForCatalogItem } from "@/server/storefront-taxonomy";

export type ProductSearchFilters = {
  q?: string;
  categorySlug?: string;
  brandSlug?: string;
  genericSlug?: string;
  source?: string;
  bangladeshOnly?: boolean;
  page?: number;
  pageSize?: number;
};

const importFailureStatuses = ["PENDING_REVIEW", "DUPLICATE"] as const;

export async function getBangladeshSourceHealth(
  sources: readonly BangladeshImportSource[] = focusedBangladeshSources,
) {
  const results = [];

  for (const source of sources) {
    const [totalProducts, sellableProducts, pendingReviews, reviewedProducts, stagingFailures, lastJob] =
      await prisma.$transaction([
        prisma.product.count({
          where: {
            sourceSyncs: {
              some: {
                source,
              },
            },
          },
        }),
        prisma.product.count({
          where: {
            salePrice: {
              gt: 0,
            },
            batches: {
              some: {
                quantity: {
                  gt: 0,
                },
              },
            },
            sourceSyncs: {
              some: {
                source,
              },
            },
          },
        }),
        prisma.product.count({
          where: {
            contentReviewStatus: "PENDING",
            sourceSyncs: {
              some: {
                source,
              },
            },
          },
        }),
        prisma.product.count({
          where: {
            contentReviewStatus: "REVIEWED",
            sourceSyncs: {
              some: {
                source,
              },
            },
          },
        }),
        prisma.importStagingRecord.count({
          where: {
            source,
            status: {
              in: [...importFailureStatuses],
            },
          },
        }),
        prisma.importJob.findFirst({
          where: {
            source,
          },
          orderBy: {
            createdAt: "desc",
          },
          select: {
            status: true,
            createdAt: true,
            processed: true,
            imported: true,
            errors: true,
          },
        }),
      ]);

    results.push({
      source,
      label: bangladeshSourceLabels[source],
      totalProducts,
      sellableProducts,
      pendingReviews,
      reviewedProducts,
      stagingFailures,
      lastJobStatus: lastJob?.status ?? null,
      lastJobAt: lastJob?.createdAt ?? null,
      lastJobProcessed: lastJob?.processed ?? 0,
      lastJobImported: lastJob?.imported ?? 0,
      lastJobErrors: lastJob?.errors ?? 0,
    });
  }

  return results;
}

type BangladeshSourceDrilldownOptions = {
  productTake?: number;
  stagingTake?: number;
  jobTake?: number;
};

export async function getBangladeshSourceDrilldown(
  source: BangladeshImportSource,
  options: BangladeshSourceDrilldownOptions = {},
) {
  const { productTake = 24, stagingTake = 20, jobTake = 10 } = options;
  const [sourceHealthRow] = await getBangladeshSourceHealth([source]);
  const [products, stagingHistory, jobHistory] = await prisma.$transaction([
    prisma.product.findMany({
      where: {
        sourceSyncs: {
          some: {
            source,
          },
        },
      },
      orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
      take: productTake,
      include: {
        category: {
          select: {
            name: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
        generic: {
          select: {
            name: true,
          },
        },
        batches: {
          select: {
            quantity: true,
            expiryDate: true,
          },
        },
        sourceSyncs: {
          where: {
            source,
          },
          orderBy: {
            updatedAt: "desc",
          },
          take: 1,
        },
      },
    }),
    prisma.importStagingRecord.findMany({
      where: {
        source,
      },
      orderBy: [{ createdAt: "desc" }],
      take: stagingTake,
    }),
    prisma.importJob.findMany({
      where: {
        source,
      },
      orderBy: [{ createdAt: "desc" }],
      take: jobTake,
    }),
  ]);

  return {
    source: sourceHealthRow.source,
    label: sourceHealthRow.label,
    health: sourceHealthRow,
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      strength: product.strength,
      dosageForm: product.dosageForm,
      categoryName: product.category.name,
      genericName: product.generic.name,
      companyName: product.company.name,
      salePrice: Number(product.salePrice),
      mrp: Number(product.mrp),
      stock: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      lastSyncedAt: product.sourceSyncs[0]?.lastSyncedAt ?? product.lastSyncedAt ?? product.updatedAt,
      sourceUrl: product.sourceSyncs[0]?.sourceUrl ?? product.sourceUrl ?? null,
      contentReviewStatus: product.contentReviewStatus,
      isActive: product.isActive,
    })),
    stagingHistory: stagingHistory.map((row) => ({
      id: row.id,
      brandName: row.brandName,
      genericName: row.genericName,
      companyName: row.companyName,
      status: row.status,
      sourceUrl: row.sourceUrl,
      reviewNotes: row.reviewNotes,
      createdAt: row.createdAt,
      reviewedAt: row.reviewedAt,
      importedProductId: row.importedProductId,
    })),
    jobHistory: jobHistory.map((job) => ({
      id: job.id,
      status: job.status,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      totalRecords: job.totalRecords,
      processed: job.processed,
      imported: job.imported,
      updated: job.updated,
      skipped: job.skipped,
      errors: job.errors,
      errorSummary: job.errorSummary,
    })),
  };
}

export async function getHomeData() {
  noStore();

  const [banners, featuredProducts, brands, publishedCatalogItems] = await Promise.all([
    prisma.banner.findMany({
      where: {
        isActive: true,
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      include: {
        brand: true,
        company: true,
        generic: true,
        category: true,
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
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      take: 12,
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    }),
    prisma.medicineCatalog.findMany({
      where: {
        publishedAt: {
          not: null,
        },
      },
      select: {
        legacyProductId: true,
        id: true,
        canonicalName: true,
        dosageForm: true,
        description: true,
        indications: true,
        therapeuticClass: true,
        pregnancyLactation: true,
        precautionsWarnings: true,
        generic: {
          select: {
            name: true,
          },
        },
      },
    }),
  ]);

  const publishedLinkedIds = [...new Set(publishedCatalogItems.map((item) => item.legacyProductId).filter((value): value is string => Boolean(value)))];
  const legacyWithoutPublishedWhere = publishedLinkedIds.length
    ? {
        isActive: true,
        id: {
          notIn: publishedLinkedIds,
        },
      }
    : {
        isActive: true,
      };

  const [categories, unpublishedLegacyProductCount] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            products: {
              where: legacyWithoutPublishedWhere,
            },
          },
        },
      },
    }),
    prisma.product.count({
      where: legacyWithoutPublishedWhere,
    }),
  ]);

  const catalogCountByCategory = new Map<string, number>();
  for (const item of publishedCatalogItems) {
    const slugs = getCategorySlugsForCatalogItem(getCategoryClassifierInputFromCatalogItem(item));

    for (const slug of slugs) {
      catalogCountByCategory.set(slug, (catalogCountByCategory.get(slug) ?? 0) + 1);
    }
  }

  return {
    banners,
    categories: categories
      .map((category) => ({
        ...category,
        productCount: category._count.products + (catalogCountByCategory.get(category.slug) ?? 0),
      }))
      .sort((left, right) => right.productCount - left.productCount || left.name.localeCompare(right.name)),
    featuredProducts: featuredProducts.map((product) => ({
      ...product,
      stock: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      primaryImage: product.productImages[0]?.url ?? null,
    })),
    brands,
    totalMedicineCount: publishedCatalogItems.length + unpublishedLegacyProductCount,
  };
}

export async function searchProducts(filters: ProductSearchFilters) {
  const { page, pageSize, skip, take } = getPagination({ page: filters.page, pageSize: filters.pageSize });

  const andClauses = [
    {
      isActive: true,
    },
    ...(filters.categorySlug
      ? [
          {
            category: {
              slug: filters.categorySlug,
            },
          },
        ]
      : []),
    ...(filters.brandSlug
      ? [
          {
            brand: {
              slug: filters.brandSlug,
            },
          },
        ]
      : []),
    ...(filters.genericSlug
      ? [
          {
            generic: {
              slug: filters.genericSlug,
            },
          },
        ]
      : []),
    ...(filters.q
      ? [
          {
            OR: [
              { name: { contains: filters.q, mode: "insensitive" as const } },
              { strength: { contains: filters.q, mode: "insensitive" as const } },
              { dosageForm: { contains: filters.q, mode: "insensitive" as const } },
              { searchKeywords: { contains: filters.q, mode: "insensitive" as const } },
              { company: { name: { contains: filters.q, mode: "insensitive" as const } } },
              { generic: { name: { contains: filters.q, mode: "insensitive" as const } } },
              { brand: { name: { contains: filters.q, mode: "insensitive" as const } } },
            ],
          },
        ]
      : []),
    ...(filters.source && isLegacyBangladeshCatalogSource(filters.source)
      ? [
          {
            sourceSyncs: {
              some: {
                source: filters.source,
              },
            },
          },
        ]
      : []),
    ...(filters.bangladeshOnly && !filters.source
      ? [
          {
            OR: [
              {
                company: {
                  country: {
                    equals: "Bangladesh",
                  },
                },
              },
              {
                sourceSyncs: {
                  some: {
                  source: {
                    in: [...legacyBangladeshCatalogSources],
                  },
                },
              },
              },
            ],
          },
        ]
      : []),
  ];
  const where = andClauses.length === 1 ? andClauses[0] : { AND: andClauses };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        brand: true,
        generic: true,
        company: true,
        category: true,
        batches: {
          select: {
            quantity: true,
            expiryDate: true,
          },
        },
        productImages: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
      skip,
      take,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    page,
    pageSize,
    total,
    totalPages,
    products: products.map((product) => ({
      ...product,
      stock: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      primaryImage: product.productImages[0]?.url ?? null,
      nearExpiry: product.batches.some((batch) => batch.expiryDate <= addDays(new Date(), 45)),
    })),
  };
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      brand: true,
      generic: true,
      company: true,
      batches: {
        orderBy: {
          expiryDate: "asc",
        },
      },
      productImages: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!product) return null;

  const [relatedProducts, reviews] = await Promise.all([
    prisma.product.findMany({
      where: {
        id: {
          not: product.id,
        },
        OR: [{ categoryId: product.categoryId }, { genericId: product.genericId }],
        isActive: true,
      },
      take: 6,
      include: {
        brand: true,
        generic: true,
        company: true,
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
    }),
    prisma.productReview.findMany({
      where: {
        productId: product.id,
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
    }),
  ]);

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0 ? reviews.reduce((total, item) => total + item.rating, 0) / totalReviews : 0;
  const ratingBreakdown = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: reviews.filter((item) => item.rating === rating).length,
  }));

  return {
    ...product,
    stock: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
    primaryImage: product.productImages.find((item) => item.isPrimary)?.url ?? product.productImages[0]?.url ?? null,
    reviews: reviews.map((review) => ({
      ...review,
      userName: review.user.name ?? "Verified Customer",
    })),
    reviewStats: {
      averageRating,
      totalReviews,
      ratingBreakdown,
    },
    relatedProducts: relatedProducts.map((item) => ({
      ...item,
      stock: item.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      primaryImage: item.productImages[0]?.url ?? null,
    })),
  };
}

export async function getCategoryBySlug(slug: string) {
  return prisma.category.findUnique({
    where: {
      slug,
    },
    include: {
      products: {
        where: {
          isActive: true,
        },
        include: {
          brand: true,
          generic: true,
          company: true,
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
      },
    },
  });
}

export async function getBrandBySlug(slug: string) {
  return prisma.brand.findUnique({
    where: {
      slug,
    },
    include: {
      products: {
        where: {
          isActive: true,
        },
        include: {
          generic: true,
          company: true,
          category: true,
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
      },
    },
  });
}

export async function getGenericBySlug(slug: string) {
  return prisma.generic.findUnique({
    where: {
      slug,
    },
    include: {
      products: {
        where: {
          isActive: true,
        },
        include: {
          brand: true,
          company: true,
          category: true,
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
      },
    },
  });
}

export async function getCustomerDashboardData(userId: string) {
  const activeOrderStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"];

  const [
    customer,
    totalOrders,
    activeOrders,
    deliveredOrders,
    prescriptionOrders,
    savedAddresses,
    wishlistCount,
    reviewsWritten,
    paidSpend,
    statusBreakdown,
    recentOrders,
    addresses,
    wishlistPreview,
    cart,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    }),
    prisma.order.count({
      where: { customerId: userId },
    }),
    prisma.order.count({
      where: {
        customerId: userId,
        status: {
          in: activeOrderStatuses,
        },
      },
    }),
    prisma.order.count({
      where: {
        customerId: userId,
        status: "DELIVERED",
      },
    }),
    prisma.order.count({
      where: {
        customerId: userId,
        items: {
          some: {
            product: {
              prescriptionRequired: true,
            },
          },
        },
      },
    }),
    prisma.address.count({
      where: { userId },
    }),
    prisma.wishlistItem.count({
      where: { userId },
    }),
    prisma.productReview.count({
      where: { userId },
    }),
    prisma.order.aggregate({
      where: {
        customerId: userId,
        paymentStatus: "PAID",
      },
      _sum: {
        total: true,
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: {
        customerId: userId,
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _count: {
          status: "desc",
        },
      },
    }),
    prisma.order.findMany({
      where: {
        customerId: userId,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                prescriptionRequired: true,
              },
            },
          },
        },
        shippingAddress: {
          select: {
            area: true,
            district: true,
          },
        },
      },
      orderBy: {
        placedAt: "desc",
      },
      take: 5,
    }),
    prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      take: 3,
    }),
    prisma.wishlistItem.findMany({
      where: {
        userId,
      },
      include: {
        product: {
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
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 4,
    }),
    prisma.cart.findUnique({
      where: {
        userId,
      },
      include: {
        items: {
          include: {
            product: {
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
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    }),
  ]);

  if (!customer) return null;

  const cartItems = cart?.items ?? [];
  const cartItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cartItems.reduce((acc, item) => acc + Number(item.product.salePrice) * item.quantity, 0);

  return {
    customer,
    cards: {
      totalOrders,
      activeOrders,
      deliveredOrders,
      savedAddresses,
      wishlistCount,
      cartItemCount,
      totalSpend: Number(paidSpend._sum.total ?? 0),
      prescriptionOrders,
      reviewsWritten,
    },
    statusBreakdown: statusBreakdown.map((item) => ({
      status: item.status,
      count: item._count._all,
    })),
    recentOrders: recentOrders.map((order) => ({
      id: order.id,
      orderNo: order.orderNo,
      status: order.status,
      paymentStatus: order.paymentStatus,
      placedAt: order.placedAt,
      total: Number(order.total),
      itemCount: order.items.reduce((acc, item) => acc + item.quantity, 0),
      prescriptionItems: order.items.filter((item) => item.product.prescriptionRequired).length,
      destination:
        [order.shippingAddress?.area, order.shippingAddress?.district].filter(Boolean).join(", ") || "Address on file",
      productNames: order.items.map((item) => item.product.name),
    })),
    addresses,
    wishlistPreview: wishlistPreview.map((item) => ({
      id: item.product.id,
      slug: item.product.slug,
      name: item.product.name,
      strength: item.product.strength,
      salePrice: item.product.salePrice.toString(),
      mrp: item.product.mrp.toString(),
      genericName: item.product.generic.name,
      prescriptionRequired: item.product.prescriptionRequired,
      stock: item.product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      primaryImage: item.product.productImages[0]?.url ?? null,
    })),
    cartPreview: {
      itemCount: cartItemCount,
      subtotal: cartSubtotal,
      items: cartItems.slice(0, 3).map((item) => ({
        id: item.id,
        quantity: item.quantity,
        name: item.product.name,
        slug: item.product.slug,
        strength: item.product.strength,
        salePrice: item.product.salePrice.toString(),
        genericName: item.product.generic.name,
        prescriptionRequired: item.product.prescriptionRequired,
        stock: item.product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
        primaryImage: item.product.productImages[0]?.url ?? null,
      })),
    },
  };
}

export async function getAdminDashboardData() {
  const now = new Date();
  const startDate = startOfMonth(now);
  const openOrderStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"];

  const [
    totalOrders,
    totalCustomers,
    lowStockProducts,
    topProducts,
    topCategories,
    revenue,
    monthlyOrders,
    expiryRisk,
    openOrders,
    inventoryBatches,
    nearExpiryBatches,
    recentOrders,
    purchaseStatus,
    recentPurchases,
    pendingImageReviews,
    pendingImports,
    activeCoupons,
    pendingPaymentReview,
    bangladeshSourceHealth,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.user.count({
      where: {
        role: "CUSTOMER",
      },
    }),
    prisma.product.findMany({
      include: {
        batches: {
          select: {
            quantity: true,
          },
        },
        category: true,
      },
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: {
        quantity: true,
        lineTotal: true,
      },
      orderBy: {
        _sum: {
          quantity: "desc",
        },
      },
      take: 5,
    }),
    prisma.product.groupBy({
      by: ["categoryId"],
      _count: {
        _all: true,
      },
      orderBy: {
        _count: {
          categoryId: "desc",
        },
      },
      take: 5,
    }),
    prisma.order.aggregate({
      where: {
        paymentStatus: "PAID",
        placedAt: {
          gte: startDate,
        },
      },
      _sum: {
        total: true,
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
      where: {
        placedAt: {
          gte: startDate,
        },
      },
    }),
    prisma.inventoryBatch.count({
      where: {
        expiryDate: {
          lte: addDays(now, 60),
        },
      },
    }),
    prisma.order.count({
      where: {
        status: {
          in: openOrderStatuses,
        },
      },
    }),
    prisma.inventoryBatch.findMany({
      where: {
        quantity: {
          gt: 0,
        },
      },
      include: {
        warehouse: true,
        product: {
          select: {
            id: true,
          },
        },
      },
    }),
    prisma.inventoryBatch.findMany({
      where: {
        expiryDate: {
          gt: now,
          lte: addDays(now, 60),
        },
        quantity: {
          gt: 0,
        },
      },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: {
        expiryDate: "asc",
      },
      take: 6,
    }),
    prisma.order.findMany({
      include: {
        customer: true,
        items: {
          select: {
            quantity: true,
          },
        },
      },
      orderBy: {
        placedAt: "desc",
      },
      take: 6,
    }),
    prisma.purchaseOrder.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
      where: {
        purchaseDate: {
          gte: startDate,
        },
      },
    }),
    prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        warehouse: true,
        items: {
          select: {
            quantity: true,
          },
        },
      },
      orderBy: {
        purchaseDate: "desc",
      },
      take: 4,
    }),
    prisma.imageCandidate.count({
      where: {
        status: "PENDING",
      },
    }),
    prisma.importJob.count({
      where: {
        status: {
          in: ["PENDING", "RUNNING"],
        },
      },
    }),
    prisma.coupon.count({
      where: {
        isActive: true,
        endsAt: {
          gte: now,
        },
      },
    }),
    prisma.order.count({
      where: {
        paymentMethod: {
          in: [...manualPaymentMethodValues],
        },
        paymentStatus: "PENDING",
      },
    }),
    getBangladeshSourceHealth(),
  ]);

  const productMap = new Map(
    (
      await prisma.product.findMany({
        where: {
          id: {
            in: topProducts.map((item) => item.productId),
          },
        },
      })
    ).map((item) => [item.id, item]),
  );

  const categoryMap = new Map(
    (
      await prisma.category.findMany({
        where: {
          id: {
            in: topCategories.map((item) => item.categoryId),
          },
        },
      })
    ).map((item) => [item.id, item]),
  );

  const warehouseSummary = Array.from(
    inventoryBatches.reduce(
      (acc, batch) => {
        const current = acc.get(batch.warehouseId) ?? {
          warehouseId: batch.warehouseId,
          warehouseName: batch.warehouse.name,
          warehouseCode: batch.warehouse.code,
          totalUnits: 0,
          stockValue: 0,
          productIds: new Set<string>(),
        };

        current.totalUnits += batch.quantity;
        current.stockValue += batch.quantity * Number(batch.purchasePrice);
        current.productIds.add(batch.product.id);
        acc.set(batch.warehouseId, current);
        return acc;
      },
      new Map<
        string,
        {
          warehouseId: string;
          warehouseName: string;
          warehouseCode: string;
          totalUnits: number;
          stockValue: number;
          productIds: Set<string>;
        }
      >(),
    ).values(),
  ).map((item) => ({
    warehouseId: item.warehouseId,
    warehouseName: item.warehouseName,
    warehouseCode: item.warehouseCode,
    totalUnits: item.totalUnits,
    stockValue: item.stockValue,
    productCount: item.productIds.size,
  }));

  const lowStockAll = lowStockProducts
    .map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      categoryName: product.category.name,
      stock: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      reorderThreshold: product.reorderThreshold,
    }))
    .filter((product) => product.stock <= product.reorderThreshold)
    .sort((a, b) => a.stock - b.stock);

  const lowStock = lowStockAll.slice(0, 6);

  const stockValue = inventoryBatches.reduce((acc, batch) => acc + batch.quantity * Number(batch.purchasePrice), 0);

  return {
    cards: {
      totalOrders,
      totalCustomers,
      lowStockCount: lowStockAll.length,
      monthRevenue: Number(revenue._sum.total ?? 0),
      expiryRisk,
      openOrders,
      stockValue,
      pendingImageReviews,
      pendingImports,
      activeCoupons,
      pendingPaymentReview,
    },
    topProducts: topProducts.map((item) => ({
      productName: productMap.get(item.productId)?.name ?? "Unknown",
      qty: item._sum.quantity ?? 0,
      sales: Number(item._sum.lineTotal ?? 0),
    })),
    topCategories: topCategories.map((item) => ({
      categoryName: categoryMap.get(item.categoryId)?.name ?? "Unknown",
      count: item._count._all,
    })),
    monthlyOrders: monthlyOrders.map((item) => ({
      status: item.status,
      count: item._count._all,
    })),
    lowStock,
    nearExpiry: nearExpiryBatches.map((batch) => ({
      id: batch.id,
      productName: batch.product.name,
      batchNo: batch.batchNo,
      expiryDate: batch.expiryDate,
      quantity: batch.quantity,
      warehouseName: batch.warehouse.name,
    })),
    recentOrders: recentOrders.map((order) => ({
      id: order.id,
      orderNo: order.orderNo,
      customerName: order.customer.name,
      status: order.status,
      paymentStatus: order.paymentStatus,
      total: Number(order.total),
      placedAt: order.placedAt,
      itemCount: order.items.reduce((acc, item) => acc + item.quantity, 0),
    })),
    purchaseStatus: purchaseStatus.map((item) => ({
      status: item.status,
      count: item._count._all,
    })),
    recentPurchases: recentPurchases.map((purchase) => ({
      id: purchase.id,
      invoiceNo: purchase.invoiceNo,
      supplierName: purchase.supplier.name,
      warehouseName: purchase.warehouse.name,
      status: purchase.status,
      total: Number(purchase.total),
      purchaseDate: purchase.purchaseDate,
      units: purchase.items.reduce((acc, item) => acc + item.quantity, 0),
    })),
    warehouseSummary,
    bangladeshSourceHealth,
  };
}

export async function getInventoryAlerts() {
  const today = new Date();
  const nearExpiryDate = addDays(today, 90);

  const [lowStock, nearExpiry, expired] = await Promise.all([
    prisma.product.findMany({
      include: {
        batches: {
          select: {
            quantity: true,
            warehouse: true,
          },
        },
      },
      where: { isActive: true },
    }),
    prisma.inventoryBatch.findMany({
      where: {
        expiryDate: {
          gt: today,
          lte: nearExpiryDate,
        },
      },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: {
        expiryDate: "asc",
      },
      take: 100,
    }),
    prisma.inventoryBatch.findMany({
      where: {
        expiryDate: {
          lte: endOfDay(today),
        },
        quantity: {
          gt: 0,
        },
      },
      include: {
        product: true,
        warehouse: true,
      },
      orderBy: {
        expiryDate: "desc",
      },
      take: 100,
    }),
  ]);

  return {
    lowStock: lowStock
      .map((product) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        reorderThreshold: product.reorderThreshold,
        quantity: product.batches.reduce((acc, batch) => acc + batch.quantity, 0),
      }))
      .filter((product) => product.quantity <= product.reorderThreshold)
      .sort((a, b) => a.quantity - b.quantity)
      .slice(0, 100),
    nearExpiry,
    expired,
  };
}

export async function getSalesSeries(days = 14) {
  const fromDate = subDays(new Date(), days);

  const orders = await prisma.order.findMany({
    where: {
      placedAt: {
        gte: fromDate,
      },
      paymentStatus: "PAID",
    },
    select: {
      placedAt: true,
      total: true,
    },
    orderBy: {
      placedAt: "asc",
    },
  });

  const grouped = new Map<string, number>();

  for (const order of orders) {
    const key = order.placedAt.toISOString().slice(0, 10);
    grouped.set(key, (grouped.get(key) ?? 0) + Number(order.total));
  }

  return Array.from(grouped.entries()).map(([date, total]) => ({
    date,
    total,
  }));
}
