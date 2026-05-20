import { publishMedicineStagingRecords, reviewMedicineStagingRecords, runMedicineImportToCompletion } from "@/lib/catalog/import-workflow";
import { fetchOpenFdaLabelPage, mapOpenFdaRecord } from "@/lib/import/adapters/openfda";
import { prisma } from "@/lib/prisma";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
        notes: "CLI auto-approve requested for openFDA reference import.",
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

async function discoverOpenFdaSourceUrls(targetLimit: number, pageSize: number, delayMs: number, initialSkip = 0) {
  const urls = new Set<string>();
  let offset = Math.max(0, initialSkip);
  let totalAvailable = Number.POSITIVE_INFINITY;

  while (urls.size < targetLimit && offset < totalAvailable) {
    const page = await fetchOpenFdaLabelPage({
      limit: pageSize,
      skip: offset,
    });

    totalAvailable = page.total;

    if (!page.results.length) {
      break;
    }

    for (const rawRecord of page.results) {
      if (urls.size >= targetLimit) {
        break;
      }

      const mapped = mapOpenFdaRecord(rawRecord);
      if (!mapped?.brandName || !mapped.genericName || !mapped.companyName) {
        continue;
      }

      urls.add(mapped.sourceUrl);
    }

    offset += page.results.length;
    if (urls.size < targetLimit && offset < totalAvailable) {
      await wait(delayMs);
    }
  }

  return [...urls];
}

async function main() {
  const args = parseArgs();
  const targetLimit = Math.max(1, Number(args.limit ?? "1000"));
  const pageSize = Math.max(10, Math.min(Number(args.pageSize ?? "100"), 100));
  const delayMs = Math.max(100, Math.min(Number(args.delayMs ?? "250"), 5000));
  const skip = Math.max(0, Number(args.skip ?? "0"));
  const maxConcurrency = Math.max(1, Math.min(Number(args.concurrency ?? "3"), 5));
  const dryRun = args.dryRun === "true" || args["dry-run"] === "true";
  const approveAll = args.approveAll === "true" || args["approve-all"] === "true";
  const publishApproved = args.publishApproved === "true" || args["publish-approved"] === "true";

  const urls = await discoverOpenFdaSourceUrls(targetLimit, pageSize, delayMs, skip);

  if (!urls.length) {
    throw new Error("No reference medicine source URLs were discovered from openFDA.");
  }

  const job = await runMedicineImportToCompletion({
    source: "OPENFDA",
    urls,
    importKind: dryRun ? "DRY_RUN" : "IMPORT",
    batchSize: Math.min(urls.length, 25),
    maxAttempts: 3,
    maxConcurrency,
    delayMs,
  });

  await autoReviewAndPublish(job.id, approveAll, publishApproved);

  const refreshedJob = await prisma.medicineImportJob.findUniqueOrThrow({
    where: { id: job.id },
  });

  console.log(
    JSON.stringify(
      {
        id: refreshedJob.id,
        source: refreshedJob.source,
        status: refreshedJob.status,
        skip,
        discoveredUrls: urls.length,
        totalRecords: refreshedJob.totalRecords,
        processed: refreshedJob.processed,
        staged: refreshedJob.staged,
        approved: refreshedJob.approved,
        published: refreshedJob.published,
        failed: refreshedJob.failed,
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
