import { prisma } from "@/lib/prisma";

async function main() {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      productImages: {
        none: {},
      },
    },
    select: {
      id: true,
      name: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  let updated = 0;

  for (const product of products) {
    const linkedCatalog = await prisma.medicineCatalog.findUnique({
      where: {
        legacyProductId: product.id,
      },
      select: {
        images: {
          take: 1,
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          select: {
            imageUrl: true,
            altText: true,
          },
        },
      },
    });

    const image = linkedCatalog?.images[0];

    await prisma.productImage.create({
      data: {
        productId: product.id,
        url: image?.imageUrl ?? "/images/medicine-placeholder.svg",
        altText: image?.altText ?? `${product.name} placeholder image`,
        isPrimary: true,
      },
    });

    updated += 1;
  }

  console.log(
    JSON.stringify(
      {
        processed: products.length,
        updated,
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
