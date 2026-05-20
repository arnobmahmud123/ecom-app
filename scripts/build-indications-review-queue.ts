import {
  allBangladeshSources,
  type BangladeshImportSource,
} from "@/lib/import/bangladesh-sources";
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
  const targetSources = (args.sources ?? allBangladeshSources.join(","))
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter((value): value is BangladeshImportSource => allBangladeshSources.includes(value as BangladeshImportSource));
  const sourceFilter = targetSources.length ? [...targetSources] : [...allBangladeshSources];
  const queuedAt = new Date();

  const [pendingUpdate, clearedUpdate] = await prisma.$transaction([
    prisma.product.updateMany({
      where: {
        contentReviewStatus: {
          not: "REVIEWED",
        },
        sourceSyncs: {
          some: {
            source: {
              in: sourceFilter,
            },
          },
        },
        OR: [{ indications: null }, { indications: "" }],
      },
      data: {
        contentReviewStatus: "PENDING",
        contentReviewReason: "Missing indications from official source import.",
        contentReviewQueuedAt: queuedAt,
      },
    }),
    prisma.product.updateMany({
      where: {
        contentReviewStatus: "PENDING",
        sourceSyncs: {
          some: {
            source: {
              in: sourceFilter,
            },
          },
        },
        NOT: {
          OR: [{ indications: null }, { indications: "" }],
        },
      },
      data: {
        contentReviewStatus: "NONE",
        contentReviewReason: null,
        contentReviewQueuedAt: null,
        contentReviewNotes: null,
      },
    }),
  ]);

  const [pendingCount, reviewedCount, sourceBreakdown] = await Promise.all([
    prisma.product.count({
      where: {
        contentReviewStatus: "PENDING",
        sourceSyncs: {
          some: {
            source: {
              in: sourceFilter,
            },
          },
        },
      },
    }),
    prisma.product.count({
      where: {
        contentReviewStatus: "REVIEWED",
        sourceSyncs: {
          some: {
            source: {
              in: sourceFilter,
            },
          },
        },
      },
    }),
    prisma.productSourceSync.groupBy({
      by: ["source"],
      where: {
        source: {
          in: sourceFilter,
        },
        product: {
          contentReviewStatus: "PENDING",
        },
      },
      _count: {
        source: true,
      },
    }),
  ]);

  console.log(
    JSON.stringify(
      {
        targetSources: sourceFilter,
        queued: pendingUpdate.count,
        cleared: clearedUpdate.count,
        pendingCount,
        reviewedCount,
        sourceBreakdown: sourceBreakdown
          .map((item) => ({ source: item.source, count: item._count.source }))
          .sort((left, right) => right.count - left.count),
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
