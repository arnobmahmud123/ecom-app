import { publishMedicineStagingRecords, reviewMedicineStagingRecords, runMedicineImportToCompletion } from "@/lib/catalog/import-workflow";
import { prisma } from "@/lib/prisma";

function parseArgs() {
  const args = process.argv.slice(2);
  const urlsArg = args.find((arg) => arg.startsWith("--urls="));
  const dryRun = args.includes("--dry-run");
  const approveAll = args.includes("--approve-all");
  const publishApproved = args.includes("--publish-approved");
  const concurrencyArg = args.find((arg) => arg.startsWith("--concurrency="));
  const delayArg = args.find((arg) => arg.startsWith("--delay="));

  const urls = urlsArg
    ? urlsArg
        .replace("--urls=", "")
        .split(",")
        .map((url) => url.trim())
        .filter(Boolean)
    : [];

  return {
    urls,
    dryRun,
    approveAll,
    publishApproved,
    maxConcurrency: concurrencyArg ? Number(concurrencyArg.replace("--concurrency=", "")) : 2,
    delayMs: delayArg ? Number(delayArg.replace("--delay=", "")) : 1200,
  };
}

async function main() {
  const { urls, dryRun, approveAll, publishApproved, maxConcurrency, delayMs } = parseArgs();

  if (!urls.length) {
    throw new Error("Provide at least one URL via --urls=<url1,url2>");
  }

  const job = await runMedicineImportToCompletion({
    source: "MEDEX",
    urls,
    importKind: dryRun ? "DRY_RUN" : "IMPORT",
    batchSize: 25,
    maxAttempts: 3,
    maxConcurrency,
    delayMs,
  });

  let actorId: string | undefined;
  if (approveAll || publishApproved) {
    actorId = (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
    if (!actorId) {
      throw new Error("approve/publish flags require an ADMIN user in the database.");
    }
  }

  if (approveAll && actorId) {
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
        notes: "CLI auto-approve requested for MedEx import.",
      });
    }
  }

  if (publishApproved && actorId) {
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
