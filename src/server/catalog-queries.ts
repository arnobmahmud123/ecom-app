import { getPagination } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";

export type CatalogReviewFilters = {
  q?: string;
  status?: string;
  source?: string;
  page?: number;
  pageSize?: number;
};

export async function getCatalogReviewDashboard(filters: CatalogReviewFilters = {}) {
  const pagination = getPagination(filters);
  const query = filters.q?.trim();
  const where = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.source ? { source: filters.source } : {}),
    ...(query
      ? {
          OR: [
            { brandName: { contains: query, mode: "insensitive" as const } },
            { genericName: { contains: query, mode: "insensitive" as const } },
            { manufacturerName: { contains: query, mode: "insensitive" as const } },
            { duplicateKey: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [jobSummary, stagingCounts, jobs, stagingRows, publishedCount] = await Promise.all([
    prisma.medicineImportJob.aggregate({
      _count: { _all: true },
      _sum: {
        totalRecords: true,
        processed: true,
        staged: true,
        approved: true,
        published: true,
        failed: true,
      },
    }),
    prisma.medicineImportStagingRecord.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.medicineImportJob.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 12,
      include: {
        _count: {
          select: {
            rawRecords: true,
            stagingRows: true,
            logs: true,
            publishLogs: true,
          },
        },
      },
    }),
    prisma.medicineImportStagingRecord.findMany({
      where,
      orderBy: [{ reviewedAt: "asc" }, { createdAt: "desc" }],
      skip: pagination.skip,
      take: pagination.take,
      include: {
        duplicateMedicine: {
          select: {
            id: true,
            canonicalName: true,
            slug: true,
            manufacturer: {
              select: { name: true },
            },
          },
        },
        mergeTargetMedicine: {
          select: {
            id: true,
            canonicalName: true,
            slug: true,
          },
        },
        publishedMedicine: {
          select: {
            id: true,
            canonicalName: true,
            slug: true,
          },
        },
        logs: {
          orderBy: [{ createdAt: "desc" }],
          take: 3,
        },
      },
    }),
    prisma.medicineCatalog.count({
      where: {
        publishedAt: { not: null },
      },
    }),
  ]);

  const total = await prisma.medicineImportStagingRecord.count({ where });

  return {
    cards: {
      jobs: jobSummary._count._all,
      queuedRecords: jobSummary._sum.totalRecords ?? 0,
      stagedRecords: jobSummary._sum.staged ?? 0,
      approvedRecords: jobSummary._sum.approved ?? 0,
      publishedRecords: jobSummary._sum.published ?? 0,
      failedRecords: jobSummary._sum.failed ?? 0,
      liveCatalog: publishedCount,
    },
    stagingCounts,
    jobs,
    rows: stagingRows,
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pagination.pageSize)),
  };
}

export type PrescriptionQueueFilters = {
  status?: string;
  page?: number;
  pageSize?: number;
};

export async function getPrescriptionQueue(filters: PrescriptionQueueFilters = {}) {
  const pagination = getPagination(filters);
  const where = filters.status ? { status: filters.status } : {};

  const [counts, items, total] = await Promise.all([
    prisma.prescriptionSubmission.groupBy({
      by: ["status"],
      _count: { status: true },
    }),
    prisma.prescriptionSubmission.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: pagination.skip,
      take: pagination.take,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                strength: true,
                prescriptionRequired: true,
              },
            },
          },
        },
        orders: {
          select: {
            id: true,
            orderNo: true,
            status: true,
            placedAt: true,
          },
          orderBy: [{ placedAt: "desc" }],
          take: 5,
        },
      },
    }),
    prisma.prescriptionSubmission.count({ where }),
  ]);

  return {
    counts,
    items,
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pagination.pageSize)),
  };
}
