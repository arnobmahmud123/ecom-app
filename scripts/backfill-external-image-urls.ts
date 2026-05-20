import { prisma } from "@/lib/prisma";
import { buildCommonsFallbackPool, pickCommonsCandidate } from "@/lib/images/commons";
import { assignApprovedExternalImage } from "@/lib/images/sync";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const admin = await prisma.user.findFirst({
    where: {
      role: "ADMIN",
    },
    select: {
      id: true,
    },
  });

  const products = await prisma.product.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      generic: true,
    },
  });

  const fallbackPool = await buildCommonsFallbackPool();
  let fallbackIndex = 0;
  let assigned = 0;
  let failed = 0;

  for (const product of products) {
    let candidate = await pickCommonsCandidate({
      productName: product.name,
      genericName: product.generic.name,
      dosageForm: product.dosageForm,
    });

    if (!candidate && fallbackPool.length) {
      candidate = fallbackPool[fallbackIndex % fallbackPool.length];
      fallbackIndex += 1;
    }

    if (!candidate) {
      failed += 1;
      continue;
    }

    await assignApprovedExternalImage({
      productId: product.id,
      altText: `${product.name} ${product.strength ?? ""}`.trim(),
      candidate,
      reviewerId: admin?.id ?? null,
      makePrimary: true,
    });

    assigned += 1;
    await wait(250);
  }

  console.log(`External image URL backfill complete. Assigned: ${assigned}, failed: ${failed}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
