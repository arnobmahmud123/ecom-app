import { publishMedicineStagingRecords, reviewMedicineStagingRecords, runMedicineImportToCompletion } from "@/lib/catalog/import-workflow";
import {
  bangladeshManufacturerDiscoverers,
  type BangladeshManufacturerSource,
} from "@/lib/import/adapters/bangladesh-manufacturers";
import { prisma } from "@/lib/prisma";

const SOURCE_ALIASES: Record<string, BangladeshManufacturerSource> = {
  SQUARE: "SQUARE",
  INCEPTA: "INCEPTA",
  ACME: "ACME",
  SKF: "ESKAYEF",
  ESKAYEF: "ESKAYEF",
  DRUG: "DRUG_INTL",
  DRUG_INTL: "DRUG_INTL",
  DRUGINTERNATIONAL: "DRUG_INTL",
  RENATA: "RENATA",
  BEXIMCO: "BEXIMCO",
  ACI: "ACI",
};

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

function resolveSourceToken(token: string) {
  return SOURCE_ALIASES[token.trim().toUpperCase()] ?? null;
}

async function autoReviewAndPublish(jobId: string, approveAll: boolean, publishApproved: boolean, source: string) {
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
        notes: `CLI auto-approve requested for ${source} catalog import.`,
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
  const targetLimit = Math.max(1, Number(args.limit ?? "1500"));
  const concurrency = Math.max(1, Math.min(Number(args.batchSize ?? args.concurrency ?? "3"), 5));
  const delayMs = Math.max(100, Math.min(Number(args.delayMs ?? "300"), 5000));
  const dryRun = args.dryRun === "true" || args["dry-run"] === "true";
  const approveAll = args.approveAll === "true" || args["approve-all"] === "true";
  const publishApproved = args.publishApproved === "true" || args["publish-approved"] === "true";
  const selectedSources = (args.sources ?? "square,incepta,acme,eskayef,drug,renata,beximco,aci")
    .split(",")
    .map((value) => resolveSourceToken(value))
    .filter((value): value is BangladeshManufacturerSource => Boolean(value));

  const validSources = [...new Set(selectedSources)].filter((source) => source in bangladeshManufacturerDiscoverers);
  if (!validSources.length) {
    throw new Error("No valid Bangladesh sources selected. Use --sources=square,incepta,acme,eskayef,drug,renata,beximco,aci");
  }

  const sourceSummaries: Array<{
    source: BangladeshManufacturerSource;
    discoveredUrls: number;
    queuedUrls: number;
    jobId: string;
    status: string;
    processed: number;
    staged: number;
    approved: number;
    published: number;
    failed: number;
  }> = [];

  let remaining = targetLimit;

  for (const source of validSources) {
    if (remaining <= 0) {
      break;
    }

    const discover = bangladeshManufacturerDiscoverers[source];
    const discoveredUrls = await discover();
    const queuedUrls = discoveredUrls.slice(0, remaining);

    if (!queuedUrls.length) {
      continue;
    }

    const job = await runMedicineImportToCompletion({
      source,
      urls: queuedUrls,
      importKind: dryRun ? "DRY_RUN" : "IMPORT",
      batchSize: Math.min(25, Math.max(concurrency * 4, concurrency)),
      maxAttempts: 3,
      maxConcurrency: concurrency,
      delayMs,
    });

    await autoReviewAndPublish(job.id, approveAll, publishApproved, source);

    const refreshedJob = await prisma.medicineImportJob.findUniqueOrThrow({
      where: { id: job.id },
    });

    sourceSummaries.push({
      source,
      discoveredUrls: discoveredUrls.length,
      queuedUrls: queuedUrls.length,
      jobId: refreshedJob.id,
      status: refreshedJob.status,
      processed: refreshedJob.processed,
      staged: refreshedJob.staged,
      approved: refreshedJob.approved,
      published: refreshedJob.published,
      failed: refreshedJob.failed,
    });

    remaining -= queuedUrls.length;
  }

  const totals = sourceSummaries.reduce(
    (acc, item) => ({
      discoveredUrls: acc.discoveredUrls + item.discoveredUrls,
      queuedUrls: acc.queuedUrls + item.queuedUrls,
      processed: acc.processed + item.processed,
      staged: acc.staged + item.staged,
      approved: acc.approved + item.approved,
      published: acc.published + item.published,
      failed: acc.failed + item.failed,
    }),
    {
      discoveredUrls: 0,
      queuedUrls: 0,
      processed: 0,
      staged: 0,
      approved: 0,
      published: 0,
      failed: 0,
    },
  );

  console.log(
    JSON.stringify(
      {
        sources: sourceSummaries,
        totals,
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
