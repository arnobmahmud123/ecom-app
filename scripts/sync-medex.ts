import { prisma } from "@/lib/prisma";
import { runMedicineImportToCompletion } from "@/lib/catalog/import-workflow";

async function main() {
  const trackedSources = await prisma.medicineImportStagingRecord.findMany({
    where: {
      source: "MEDEX",
      status: "PUBLISHED",
    },
    select: {
      sourceUrl: true,
    },
    distinct: ["sourceUrl"],
    take: 200,
  });

  const urls = trackedSources.map((item) => item.sourceUrl).filter(Boolean);

  if (!urls.length) {
    console.log("No tracked MedEx source URLs found.");
    return;
  }

  const job = await runMedicineImportToCompletion({
    source: "MEDEX",
    urls,
    importKind: "SYNC",
    batchSize: 25,
    maxAttempts: 3,
    maxConcurrency: 2,
    delayMs: 1500,
  });

  console.log(`Sync job completed: ${job.status}. Staged: ${job.staged}, Approved: ${job.approved}, Published: ${job.published}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
