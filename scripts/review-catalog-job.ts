import { reviewMedicineStagingRecords, syncMedicineImportJob } from "@/lib/catalog/import-workflow";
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
  const action = (args.action ?? "APPROVE").toUpperCase();

  if (!jobId) {
    throw new Error("Provide --jobId=<medicineImportJobId>");
  }

  if (action !== "APPROVE" && action !== "REJECT") {
    throw new Error("Only APPROVE or REJECT is supported by this helper.");
  }

  const actorId = (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
  if (!actorId) {
    throw new Error("Missing ADMIN user");
  }

  const rows = await prisma.medicineImportStagingRecord.findMany({
    where: {
      jobId,
      status: "PENDING_REVIEW",
    },
    select: {
      id: true,
    },
  });

  if (!rows.length) {
    await syncMedicineImportJob(jobId);
    const job = await prisma.medicineImportJob.findUnique({
      where: { id: jobId },
      select: { id: true, status: true, approved: true, published: true },
    });
    console.log(JSON.stringify({ updated: 0, job }, null, 2));
    return;
  }

  await reviewMedicineStagingRecords({
    recordIds: rows.map((row) => row.id),
    action,
    actorId,
    notes: `CLI ${action.toLowerCase()} requested for staged job ${jobId}.`,
  });

  const job = await prisma.medicineImportJob.findUniqueOrThrow({
    where: { id: jobId },
    select: {
      id: true,
      status: true,
      approved: true,
      published: true,
      failed: true,
    },
  });

  console.log(JSON.stringify({ updated: rows.length, job }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
