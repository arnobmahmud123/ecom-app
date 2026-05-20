import { publishMedicineStagingRecords, reviewMedicineStagingRecords, runMedicineImportToCompletion } from "@/lib/catalog/import-workflow";
import { discoverAroggaProductUrls } from "@/lib/import/adapters/arogga";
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

async function autoReviewAndPublish(jobId: string, approveAll: boolean, publishApproved: boolean) {
  if (!approveAll && !publishApproved) {
    return;
  }

  const actorId = (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
  if (!actorId) {
    throw new Error("approve/publish flags require an ADMIN user in the database.");
  }

  if (approveAll) {
    const stagingRows = await prisma.medicineImportStagingRecord.findMany({
      where: {
        jobId,
        status: "PENDING_REVIEW",
      },
      select: {
        id: true,
      },
    });

    if (stagingRows.length) {
      await reviewMedicineStagingRecords({
        recordIds: stagingRows.map((row) => row.id),
        action: "APPROVE",
        actorId,
        notes: "CLI auto-approve requested for Arogga import.",
      });
    }
  }

  if (publishApproved) {
    while (true) {
      const result = await publishMedicineStagingRecords({
        actorId,
        jobId,
      });

      if (!result.published) {
        break;
      }
    }
  }
}

async function main() {
  const args = parseArgs();
  const limit = Math.max(1, Number(args.limit ?? "20000"));
  const maxPages = Math.max(1, Number(args.maxPages ?? "800"));
  const concurrency = Math.max(1, Math.min(Number(args.batchSize ?? args.concurrency ?? "3"), 5));
  const delayMs = Math.max(100, Math.min(Number(args.delayMs ?? "300"), 5000));
  const dryRun = args.dryRun === "true" || args["dry-run"] === "true";
  const approveAll = args.approveAll === "true" || args["approve-all"] === "true";
  const publishApproved = args.publishApproved === "true" || args["publish-approved"] === "true";

  const discoveredUrls = await discoverAroggaProductUrls({ maxPages });
  const queuedUrls = discoveredUrls.slice(0, limit);

  if (!queuedUrls.length) {
    throw new Error("No Arogga product URLs were discovered.");
  }

  const job = await runMedicineImportToCompletion({
    source: "AROGGA",
    urls: queuedUrls,
    importKind: dryRun ? "DRY_RUN" : "IMPORT",
    batchSize: Math.min(25, Math.max(concurrency * 4, concurrency)),
    maxAttempts: 3,
    maxConcurrency: concurrency,
    delayMs,
  });

  await autoReviewAndPublish(job.id, approveAll, publishApproved);

  const refreshedJob = await prisma.medicineImportJob.findUniqueOrThrow({
    where: { id: job.id },
  });

  const duplicateCount = await prisma.medicineImportStagingRecord.count({
    where: {
      jobId: refreshedJob.id,
      status: "DUPLICATE",
    },
  });

  const pendingReviewCount = await prisma.medicineImportStagingRecord.count({
    where: {
      jobId: refreshedJob.id,
      status: "PENDING_REVIEW",
    },
  });

  const approvedCount = await prisma.medicineImportStagingRecord.count({
    where: {
      jobId: refreshedJob.id,
      status: "APPROVED",
    },
  });

  const publishedCount = await prisma.medicineImportStagingRecord.count({
    where: {
      jobId: refreshedJob.id,
      status: "PUBLISHED",
    },
  });

  console.log(
    JSON.stringify(
      {
        jobId: refreshedJob.id,
        discoveredUrls: discoveredUrls.length,
        queuedUrls: queuedUrls.length,
        status: refreshedJob.status,
        processed: refreshedJob.processed,
        staged: refreshedJob.staged,
        failed: refreshedJob.failed,
        duplicateCount,
        pendingReviewCount,
        approvedCount,
        publishedCount,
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
