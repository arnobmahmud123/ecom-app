import { prisma } from "@/lib/prisma";
import { detectDuplicateProduct } from "@/lib/import/dedupe";

async function main() {
  const rows = await prisma.importStagingRecord.findMany({
    where: {
      status: {
        in: ["PENDING_REVIEW", "APPROVED"],
      },
      source: "MEDEX",
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 1000,
  });

  let duplicates = 0;

  for (const row of rows) {
    const duplicate = await detectDuplicateProduct({
      brandName: row.brandName ?? undefined,
      genericName: row.genericName ?? undefined,
      strength: row.strength ?? undefined,
      dosageForm: row.dosageForm ?? undefined,
      companyName: row.companyName ?? undefined,
    });

    if (duplicate) {
      duplicates += 1;
      await prisma.importStagingRecord.update({
        where: {
          id: row.id,
        },
        data: {
          status: "DUPLICATE",
          duplicateOfProductId: duplicate.id,
          reviewNotes: "Auto-marked by dedupe script",
        },
      });
    }
  }

  console.log(`Dedupe complete. Marked ${duplicates} staging records as duplicate.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
