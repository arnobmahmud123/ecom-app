import { unstable_cache } from "next/cache";
import type { Prisma } from "@prisma/client";

import { bangladeshCatalogSources } from "@/lib/import/bangladesh-sources";
import { normalizeCatalogText } from "@/lib/catalog/normalize";
import { getPagination, type PaginationArgs } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";

export type MedicineCatalogSearchParams = PaginationArgs & {
  q?: string;
  source?: string;
  sources?: string[];
  bangladeshOnly?: boolean;
  manufacturerId?: string;
  genericId?: string;
  brandId?: string;
  prescriptionRequired?: boolean;
};

export function tokenizeSearchQuery(query?: string | null) {
  return normalizeCatalogText(query)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length >= 2)
    .slice(0, 8);
}

export function buildMedicineCatalogWhere(params: MedicineCatalogSearchParams): Prisma.MedicineCatalogWhereInput {
  const tokens = tokenizeSearchQuery(params.q);
  const andClauses: Prisma.MedicineCatalogWhereInput[] = [
    {
      publishedAt: {
        not: null,
      },
    },
  ];

  if (params.source) {
    andClauses.push({
      fieldSources: {
        some: {
          source: params.source,
        },
      },
    });
  } else if (params.sources?.length) {
    andClauses.push({
      fieldSources: {
        some: {
          source: {
            in: params.sources,
          },
        },
      },
    });
  } else if (params.bangladeshOnly) {
    andClauses.push({
      fieldSources: {
        some: {
          source: {
            in: [...bangladeshCatalogSources],
          },
        },
      },
    });
  }

  if (params.manufacturerId) {
    andClauses.push({ manufacturerId: params.manufacturerId });
  }
  if (params.genericId) {
    andClauses.push({ genericId: params.genericId });
  }
  if (params.brandId) {
    andClauses.push({ brandId: params.brandId });
  }
  if (typeof params.prescriptionRequired === "boolean") {
    andClauses.push({ prescriptionRequired: params.prescriptionRequired });
  }

  for (const token of tokens) {
    andClauses.push({
      OR: [
        { canonicalName: { contains: token, mode: "insensitive" } },
        { searchDocument: { contains: token, mode: "insensitive" } },
        { strength: { contains: token, mode: "insensitive" } },
        { dosageForm: { contains: token, mode: "insensitive" } },
        { manufacturer: { name: { contains: token, mode: "insensitive" } } },
        { generic: { name: { contains: token, mode: "insensitive" } } },
        { brand: { name: { contains: token, mode: "insensitive" } } },
      ],
    });
  }

  return andClauses.length > 1 ? { AND: andClauses } : andClauses[0] ?? {};
}

export async function searchPublishedMedicineCatalog(params: MedicineCatalogSearchParams) {
  const pagination = getPagination(params);
  const cacheKey = JSON.stringify({
    ...params,
    page: pagination.page,
    pageSize: pagination.pageSize,
    tokens: tokenizeSearchQuery(params.q),
  });

  return unstable_cache(
    async () => {
      const where = buildMedicineCatalogWhere(params);
      const [items, total] = await Promise.all([
        prisma.medicineCatalog.findMany({
          where,
          skip: pagination.skip,
          take: pagination.take,
          orderBy: [{ canonicalName: "asc" }],
          include: {
            manufacturer: true,
            generic: true,
            brand: true,
            price: true,
            inventory: true,
            images: {
              orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
              take: 1,
            },
          },
        }),
        prisma.medicineCatalog.count({ where }),
      ]);

      return {
        items,
        page: pagination.page,
        pageSize: pagination.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pagination.pageSize)),
      };
    },
    ["medicine-catalog-search", cacheKey],
    { revalidate: 300, tags: ["medicine-catalog"] },
  )();
}
