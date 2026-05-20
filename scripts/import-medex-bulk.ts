import fs from "node:fs/promises";
import path from "node:path";

import { publishMedicineStagingRecords, reviewMedicineStagingRecords, runMedicineImportToCompletion } from "@/lib/catalog/import-workflow";
import { discoverMedexBrandUrls } from "@/lib/import/adapters/medex";
import { prisma } from "@/lib/prisma";
import { medexBulkImportInputSchema } from "@/lib/validators/import";

function parseArgs() {
  const args = process.argv.slice(2);

  const findArg = (prefix: string) => args.find((arg) => arg.startsWith(prefix));
  const toNumber = (value: string | undefined) => (value ? Number(value) : undefined);

  const alphaArg = findArg("--alpha=");
  const urlsFile = findArg("--urls-file=")?.replace("--urls-file=", "").trim();
  const alphaKeys = alphaArg
    ? alphaArg
        .replace("--alpha=", "")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
    : undefined;

  return {
    limit: toNumber(findArg("--limit=")?.replace("--limit=", "")),
    maxConcurrency: toNumber(findArg("--concurrency=")?.replace("--concurrency=", "")),
    delayMs: toNumber(findArg("--delay=")?.replace("--delay=", "")),
    discoverDelayMs: toNumber(findArg("--discover-delay=")?.replace("--discover-delay=", "")),
    dryRun: args.includes("--dry-run"),
    approveAll: args.includes("--approve-all"),
    publishApproved: args.includes("--publish-approved"),
    herbal: args.includes("--herbal"),
    alphaKeys,
    urlsFile: urlsFile || undefined,
  };
}

async function persistDiscoverySnapshot(urls: string[], options: Record<string, unknown>) {
  const docsDir = path.join(process.cwd(), "docs");
  await fs.mkdir(docsDir, { recursive: true });

  const outputPath = path.join(docsDir, "medex-discovery-latest.json");
  const payload = {
    generatedAt: new Date().toISOString(),
    count: urls.length,
    options,
    urls,
  };

  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2), "utf8");
  return outputPath;
}

async function main() {
  const args = parseArgs();
  const parsed = medexBulkImportInputSchema.parse(args);

  let urls: string[] = [];

  if (args.urlsFile) {
    const filePath = path.isAbsolute(args.urlsFile) ? args.urlsFile : path.join(process.cwd(), args.urlsFile);
    const raw = JSON.parse(await fs.readFile(filePath, "utf8")) as unknown;
    if (Array.isArray(raw)) {
      urls = raw.filter((value): value is string => typeof value === "string");
    } else if (raw && typeof raw === "object" && Array.isArray((raw as { urls?: unknown }).urls)) {
      urls = (raw as { urls: unknown[] }).urls.filter((value): value is string => typeof value === "string");
    }

    if (!urls.length) {
      throw new Error(`No URLs found in --urls-file=${args.urlsFile}`);
    }

    urls = urls.slice(0, parsed.limit);
    console.log(`Loaded ${urls.length} URLs from ${filePath}`);
  } else {
    console.log(
      `Discovering up to ${parsed.limit} MedEx brand URLs (herbal=${parsed.herbal ? "yes" : "no"}, discoverDelay=${parsed.discoverDelayMs}ms)...`,
    );

    urls = await discoverMedexBrandUrls({
      limit: parsed.limit,
      delayMs: parsed.discoverDelayMs,
      herbal: parsed.herbal,
      alphaKeys: parsed.alphaKeys,
    });

    if (!urls.length) {
      throw new Error("No MedEx product URLs discovered. Please retry with a different alpha set.");
    }

    const snapshotPath = await persistDiscoverySnapshot(urls, parsed);
    console.log(`Discovered ${urls.length} URLs. Snapshot saved to: ${snapshotPath}`);
  }

  const job = await runMedicineImportToCompletion({
    source: "MEDEX",
    urls,
    importKind: parsed.dryRun ? "DRY_RUN" : "IMPORT",
    batchSize: Math.min(urls.length, 25),
    maxAttempts: 3,
    maxConcurrency: parsed.maxConcurrency,
    delayMs: parsed.delayMs,
  });

  let actorId: string | undefined;
  if (args.approveAll || args.publishApproved) {
    actorId = (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
    if (!actorId) {
      throw new Error("approve/publish flags require an ADMIN user in the database.");
    }
  }

  if (args.approveAll && actorId) {
    const stagingRows = await prisma.medicineImportStagingRecord.findMany({
      where: {
        jobId: job.id,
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
        notes: "CLI auto-approve requested for MedEx bulk import.",
      });
    }
  }

  if (args.publishApproved && actorId) {
    await publishMedicineStagingRecords({
      actorId,
      jobId: job.id,
    });
  }

  console.log(
    JSON.stringify(
      {
        id: job.id,
        status: job.status,
        totalRecords: job.totalRecords,
        processed: job.processed,
        staged: job.staged,
        approved: job.approved,
        published: job.published,
        failed: job.failed,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
