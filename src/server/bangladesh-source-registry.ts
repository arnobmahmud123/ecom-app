import { prisma } from "@/lib/prisma";
import {
  bangladeshSourceRegistry,
  type BangladeshCatalogSource,
  type BangladeshSourceRegistryEntry,
} from "@/lib/import/bangladesh-sources";

const pendingStagingStatuses = ["PENDING_REVIEW", "APPROVED", "DUPLICATE"] as const;

export type BangladeshSourceRegistrySummary = BangladeshSourceRegistryEntry & {
  publishedCatalogCount: number;
  pendingStagingCount: number;
  lastJobStatus: string | null;
  lastJobAt: Date | null;
  lastPublishedAt: Date | null;
};

async function getImportSourceSummary(entry: BangladeshSourceRegistryEntry): Promise<BangladeshSourceRegistrySummary> {
  const source = entry.importSource as BangladeshCatalogSource | undefined;
  if (!source) {
    return {
      ...entry,
      publishedCatalogCount: 0,
      pendingStagingCount: 0,
      lastJobStatus: null,
      lastJobAt: null,
      lastPublishedAt: null,
    };
  }

  const [publishedCatalogCount, pendingStagingCount, lastJob, lastPublishedMedicine] = await prisma.$transaction([
    prisma.medicineCatalog.count({
      where: {
        publishedAt: {
          not: null,
        },
        fieldSources: {
          some: {
            source,
          },
        },
      },
    }),
    prisma.medicineImportStagingRecord.count({
      where: {
        source,
        status: {
          in: [...pendingStagingStatuses],
        },
      },
    }),
    prisma.medicineImportJob.findFirst({
      where: {
        source,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        status: true,
        createdAt: true,
      },
    }),
    prisma.medicineCatalog.findFirst({
      where: {
        publishedAt: {
          not: null,
        },
        fieldSources: {
          some: {
            source,
          },
        },
      },
      orderBy: {
        publishedAt: "desc",
      },
      select: {
        publishedAt: true,
      },
    }),
  ]);

  return {
    ...entry,
    publishedCatalogCount,
    pendingStagingCount,
    lastJobStatus: lastJob?.status ?? null,
    lastJobAt: lastJob?.createdAt ?? null,
    lastPublishedAt: lastPublishedMedicine?.publishedAt ?? null,
  };
}

export async function getBangladeshSourceRegistrySummary() {
  const summaries: BangladeshSourceRegistrySummary[] = [];

  for (const entry of bangladeshSourceRegistry) {
    summaries.push(await getImportSourceSummary(entry));
  }

  return summaries;
}
