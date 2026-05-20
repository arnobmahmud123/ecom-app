import { exhaustMedicineImportJob } from "@/lib/catalog/import-workflow";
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
  const jobId = args.jobId ?? args["job-id"];

  if (!jobId) {
    throw new Error("Provide --jobId=<medicineImportJobId>");
  }

  if (args.resetRetry === "true" || args["reset-retry"] === "true") {
    await prisma.medicineImportRawRecord.updateMany({
      where: {
        jobId,
        status: "RETRY_PENDING",
      },
      data: {
        availableAt: new Date(),
      },
    });
  }

  const result = await exhaustMedicineImportJob(jobId, {
    maxConcurrency: Math.max(1, Math.min(Number(args.concurrency ?? "4"), 5)),
    delayMs: Math.max(100, Math.min(Number(args.delayMs ?? "150"), 5000)),
  });

  const job = await prisma.medicineImportJob.findUniqueOrThrow({
    where: {
      id: jobId,
    },
    select: {
      id: true,
      source: true,
      status: true,
      totalRecords: true,
      processed: true,
      staged: true,
      approved: true,
      published: true,
      failed: true,
      finishedAt: true,
    },
  });

  console.log(JSON.stringify({ result, job }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
