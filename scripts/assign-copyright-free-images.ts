import fs from "node:fs/promises";
import path from "node:path";

import { prisma } from "@/lib/prisma";

type PoolItem = {
  imageUrl: string;
  pageUrl: string;
  license: string;
  usageTerms: string;
  licenseType: "PUBLIC_DOMAIN" | "CREATIVE_COMMONS" | "OTHER";
  artist?: string;
  credit?: string;
};

const POOL: PoolItem[] = [
  {
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/b/bf/Hydrocodone-paracetamol-5-500.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Hydrocodone-paracetamol-5-500.jpg",
    license: "Public domain",
    usageTerms: "Public domain",
    licenseType: "PUBLIC_DOMAIN",
    artist: "Elbreapoly",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Medication_Paracetamol.JPG/1280px-Medication_Paracetamol.JPG",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Medication_Paracetamol.JPG",
    license: "CC BY-SA 3.0",
    usageTerms: "Creative Commons Attribution-Share Alike 3.0",
    licenseType: "CREATIVE_COMMONS",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Omeprazol_Activis_capsules.jpg/1280px-Omeprazol_Activis_capsules.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Omeprazol_Activis_capsules.jpg",
    license: "CC0",
    usageTerms: "Creative Commons Zero, Public Domain Dedication",
    licenseType: "PUBLIC_DOMAIN",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Omeprazol_Activis_bottle.jpg/1280px-Omeprazol_Activis_bottle.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Omeprazol_Activis_bottle.jpg",
    license: "CC0",
    usageTerms: "Creative Commons Zero, Public Domain Dedication",
    licenseType: "PUBLIC_DOMAIN",
  },
  {
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Iodine_pills.jpg/1280px-Iodine_pills.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Iodine_pills.jpg",
    license: "CC0",
    usageTerms: "Creative Commons Zero, Public Domain Dedication",
    licenseType: "PUBLIC_DOMAIN",
  },
  {
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Pill_1.jpg/1280px-Pill_1.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Pill_1.jpg",
    license: "CC0",
    usageTerms: "Creative Commons Zero, Public Domain Dedication",
    licenseType: "PUBLIC_DOMAIN",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Dynatussin_Syrup_cough_medicine4.jpg/1280px-Dynatussin_Syrup_cough_medicine4.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Dynatussin_Syrup_cough_medicine4.jpg",
    license: "CC BY-SA 4.0",
    usageTerms: "Creative Commons Attribution-Share Alike 4.0",
    licenseType: "CREATIVE_COMMONS",
  },
  {
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/7/76/Cough_medicine.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Cough_medicine.jpg",
    license: "Public domain",
    usageTerms: "Public domain",
    licenseType: "PUBLIC_DOMAIN",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Generic_amoxicillin-clavulanic_acid_tablets_with_875mg_amoxicillin.jpg/1280px-Generic_amoxicillin-clavulanic_acid_tablets_with_875mg_amoxicillin.jpg",
    pageUrl:
      "https://commons.wikimedia.org/wiki/File:Generic_amoxicillin-clavulanic_acid_tablets_with_875mg_amoxicillin.jpg",
    license: "CC BY-SA 3.0",
    usageTerms: "Creative Commons Attribution-Share Alike 3.0",
    licenseType: "CREATIVE_COMMONS",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/20120127-CefuroximeTablets-from-TKOH-SDC13826.JPG/1280px-20120127-CefuroximeTablets-from-TKOH-SDC13826.JPG",
    pageUrl: "https://commons.wikimedia.org/wiki/File:20120127-CefuroximeTablets-from-TKOH-SDC13826.JPG",
    license: "CC BY-SA 3.0",
    usageTerms: "Creative Commons Attribution-Share Alike 3.0",
    licenseType: "CREATIVE_COMMONS",
  },
  {
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/8/8e/Amoksicilin_500_091208.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Amoksicilin_500_091208.jpg",
    license: "CC BY-SA 3.0",
    usageTerms: "Creative Commons Attribution-Share Alike 3.0",
    licenseType: "CREATIVE_COMMONS",
  },
  {
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Sandoz.Methylprednisolone.4mg.jpg/1280px-Sandoz.Methylprednisolone.4mg.jpg",
    pageUrl: "https://commons.wikimedia.org/wiki/File:Sandoz.Methylprednisolone.4mg.jpg",
    license: "Public domain",
    usageTerms: "Public domain",
    licenseType: "PUBLIC_DOMAIN",
  },
];

function getExtension(url: string) {
  const pathname = new URL(url).pathname;
  const ext = pathname.split(".").pop()?.toLowerCase() ?? "jpg";
  return ext === "jpeg" ? "jpg" : ext;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function download(url: string, filePath: string) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ShasthoCare-BD-ImageSync/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Download failed (${response.status}) for ${url}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(filePath, bytes);
}

async function downloadWithRetry(url: string, filePath: string) {
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try {
      await download(url, filePath);
      return;
    } catch (error) {
      lastError = error;
      await wait(1000 * attempt);
    }
  }

  throw lastError;
}

async function main() {
  const outputDir = path.join(process.cwd(), "public", "product-images");
  const cacheDir = path.join(outputDir, "_commons-cache");
  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(cacheDir, { recursive: true });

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
    select: {
      id: true,
      slug: true,
      name: true,
      strength: true,
    },
  });

  const attributions: Array<{
    productId: string;
    productName: string;
    localPath: string;
    sourceImageUrl: string;
    sourcePageUrl: string;
    license: string;
    usageTerms: string;
  }> = [];

  const availablePool: Array<PoolItem & { cacheFile: string; ext: string }> = [];

  for (const [index, item] of POOL.entries()) {
    const ext = getExtension(item.imageUrl);
    const cacheName = `commons-${String(index + 1).padStart(2, "0")}.${ext}`;
    const cacheFile = path.join(cacheDir, cacheName);

    try {
      await downloadWithRetry(item.imageUrl, cacheFile);
      availablePool.push({
        ...item,
        cacheFile,
        ext,
      });
    } catch {
      continue;
    }

    await wait(400);
  }

  if (!availablePool.length) {
    throw new Error("Could not download any image from the copyright-free pool.");
  }

  let cursor = 0;

  for (const product of products) {
    const selected = availablePool[cursor % availablePool.length];
    cursor += 1;

    const localName = `${product.slug}.${selected.ext}`;
    const localFilePath = path.join(outputDir, localName);
    const publicPath = `/product-images/${localName}`;

    await fs.copyFile(selected.cacheFile, localFilePath);

    await prisma.productImage.updateMany({
      where: {
        productId: product.id,
      },
      data: {
        isPrimary: false,
      },
    });

    const existing = await prisma.productImage.findFirst({
      where: {
        productId: product.id,
        url: publicPath,
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      await prisma.productImage.update({
        where: { id: existing.id },
        data: {
          isPrimary: true,
          altText: `${product.name} ${product.strength ?? ""}`.trim(),
          approvedAt: new Date(),
          approvedById: admin?.id ?? null,
        },
      });
    } else {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: publicPath,
          altText: `${product.name} ${product.strength ?? ""}`.trim(),
          isPrimary: true,
          approvedAt: new Date(),
          approvedById: admin?.id ?? null,
        },
      });
    }

    await prisma.imageCandidate.create({
      data: {
        productId: product.id,
        sourceUrl: selected.imageUrl,
        sourcePageUrl: selected.pageUrl,
        attribution: [selected.artist, selected.credit].filter(Boolean).join(" | ") || "Wikimedia Commons",
        licenseType: selected.licenseType,
        status: "APPROVED",
        reviewedById: admin?.id ?? null,
        reviewedAt: new Date(),
        reviewNotes: `Downloaded from internet (Wikimedia Commons). ${selected.license}.`,
      },
    });

    attributions.push({
      productId: product.id,
      productName: product.name,
      localPath: publicPath,
      sourceImageUrl: selected.imageUrl,
      sourcePageUrl: selected.pageUrl,
      license: selected.license,
      usageTerms: selected.usageTerms,
    });
  }

  await fs.writeFile(
    path.join(outputDir, "attributions.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: "Wikimedia Commons (copyright-free/CC licensed)",
        downloadedPoolSize: availablePool.length,
        items: attributions,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(
    `Assigned internet-downloaded images to ${products.length} products using ${availablePool.length} copyright-free source files.`,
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
