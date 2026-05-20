import { publishMedicineStagingRecords } from "@/lib/catalog/import-workflow";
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

  const actorId = (await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } }))?.id;
  if (!actorId) {
    throw new Error("Missing ADMIN user");
  }

  let totalPublished = 0;
  while (true) {
    const result = await publishMedicineStagingRecords({ actorId, jobId });
    if (!result.published) {
      break;
    }

    totalPublished += result.published;
    console.log(`published batch ${result.published}, total ${totalPublished}`);
  }

  const job = await prisma.medicineImportJob.findUniqueOrThrow({
    where: { id: jobId },
    select: {
      id: true,
      source: true,
      status: true,
      processed: true,
      staged: true,
      approved: true,
      published: true,
      failed: true,
    },
  });

  console.log(JSON.stringify({ totalPublished, job }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
