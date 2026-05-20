import fs from "node:fs/promises";
import path from "node:path";

import { prisma } from "@/lib/prisma";

type CommonsCandidate = {
  imageUrl: string;
  pageUrl: string;
  title: string;
  license: string;
  usageTerms: string;
  licenseUrl?: string;
  artist?: string;
  credit?: string;
};

type CommonsApiPage = {
  title: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
};

const API_BASE = "https://commons.wikimedia.org/w/api.php";

function stripHtml(input?: string) {
  if (!input) return "";
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function getExtension(url: string) {
  try {
    const pathname = new URL(url).pathname;
    const ext = pathname.split(".").pop()?.toLowerCase() ?? "jpg";
    return ext === "jpeg" ? "jpg" : ext;
  } catch {
    return "jpg";
  }
}

function isAllowedLicense(licenseRaw: string, usageRaw: string) {
  const value = `${licenseRaw} ${usageRaw}`.toLowerCase();

  if (!value.trim()) return false;

  const blocked = ["non-free", "fair use", "copyright", "all rights reserved"];
  if (blocked.some((item) => value.includes(item))) return false;

  const allowed = [
    "public domain",
    "cc0",
    "creative commons",
    "cc-by",
    "cc by",
    "attribution-sharealike",
    "cc-by-sa",
    "cc by-sa",
  ];

  return allowed.some((item) => value.includes(item));
}

function toLicenseType(licenseRaw: string, usageRaw: string) {
  const value = `${licenseRaw} ${usageRaw}`.toLowerCase();
  if (value.includes("public domain") || value.includes("cc0")) return "PUBLIC_DOMAIN" as const;
  if (value.includes("creative commons") || value.includes("cc-by") || value.includes("cc by")) {
    return "CREATIVE_COMMONS" as const;
  }
  return "OTHER" as const;
}

async function searchCommons(query: string): Promise<CommonsCandidate[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: query,
    gsrnamespace: "6",
    gsrlimit: "20",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1400",
    format: "json",
  });

  const response = await fetch(`${API_BASE}?${params.toString()}`, {
    headers: {
      "User-Agent": "ShasthoCare-BD-ImageFetcher/1.0 (copyright-safe)",
    },
  });

  if (!response.ok) {
    throw new Error(`Commons search failed for query: ${query}`);
  }

  const data = (await response.json()) as {
    query?: {
      pages?: Record<string, CommonsApiPage>;
    };
  };

  const pages = Object.values(data.query?.pages ?? {});

  const candidates: CommonsCandidate[] = [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;

    const imageUrl = info.thumburl ?? info.url;
    if (!imageUrl) continue;

    const ext = getExtension(imageUrl);
    if (!["jpg", "png", "webp"].includes(ext)) continue;

    const license = stripHtml(info.extmetadata?.LicenseShortName?.value ?? "");
    const usageTerms = stripHtml(info.extmetadata?.UsageTerms?.value ?? "");
    if (!isAllowedLicense(license, usageTerms)) continue;

    candidates.push({
      imageUrl,
      pageUrl: info.descriptionurl ?? "",
      title: page.title,
      license,
      usageTerms,
      licenseUrl: stripHtml(info.extmetadata?.LicenseUrl?.value ?? ""),
      artist: stripHtml(info.extmetadata?.Artist?.value ?? ""),
      credit: stripHtml(info.extmetadata?.Credit?.value ?? ""),
    });
  }

  return candidates;
}

function buildQueries({
  productName,
  genericName,
  dosageForm,
}: {
  productName: string;
  genericName?: string | null;
  dosageForm?: string | null;
}) {
  const core = genericName || productName;
  const form = dosageForm ?? "medicine";

  return [
    `${core} ${form}`,
    `${core} tablets`,
    `${core} capsules`,
    `${core} medicine`,
    `${productName} medicine`,
    `${form} blister pack medicine`,
  ];
}

async function pickCandidate({
  productName,
  genericName,
  dosageForm,
}: {
  productName: string;
  genericName?: string | null;
  dosageForm?: string | null;
}) {
  const queries = buildQueries({ productName, genericName, dosageForm });

  for (const query of queries) {
    try {
      const results = await searchCommons(query);
      if (!results.length) continue;

      const normalized = `${productName} ${genericName ?? ""}`.toLowerCase();

      const directMatch = results.find((item) => {
        const haystack = `${item.title} ${item.credit} ${item.artist}`.toLowerCase();
        return normalized
          .split(" ")
          .filter(Boolean)
          .some((token) => token.length > 3 && haystack.includes(token));
      });

      return directMatch ?? results[0];
    } catch {
      continue;
    }
  }

  return null;
}

async function buildFallbackPool() {
  const fallbackQueries = [
    "medicine tablet blister pack",
    "capsule medicine closeup",
    "pharmacy pills",
    "drug bottle tablets",
    "syrup medicine bottle",
    "antibiotic tablets",
  ];

  const seen = new Set<string>();
  const pool: CommonsCandidate[] = [];

  for (const query of fallbackQueries) {
    try {
      const results = await searchCommons(query);
      for (const item of results) {
        if (seen.has(item.imageUrl)) continue;
        seen.add(item.imageUrl);
        pool.push(item);
      }
    } catch {
      continue;
    }
  }

  return pool;
}

async function downloadFile(url: string, targetPath: string) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ShasthoCare-BD-ImageFetcher/1.0 (copyright-safe)",
    },
  });

  if (!response.ok) {
    throw new Error(`Image download failed: ${url}`);
  }

  const data = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(targetPath, data);
}

async function main() {
  const outputDir = path.join(process.cwd(), "public", "product-images");
  await fs.mkdir(outputDir, { recursive: true });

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

  const attributions: Array<{
    productId: string;
    productName: string;
    localPath: string;
    sourceImageUrl: string;
    sourcePageUrl: string;
    license: string;
    usageTerms: string;
    licenseUrl?: string;
    artist?: string;
    credit?: string;
  }> = [];

  let success = 0;
  let skipped = 0;
  const fallbackPool = await buildFallbackPool();
  let fallbackIndex = 0;

  for (const product of products) {
    let candidate = await pickCandidate({
      productName: product.name,
      genericName: product.generic.name,
      dosageForm: product.dosageForm,
    });

    if (!candidate) {
      if (fallbackPool.length) {
        candidate = fallbackPool[fallbackIndex % fallbackPool.length];
        fallbackIndex += 1;
      }
    }

    if (!candidate) {
      skipped += 1;
      continue;
    }

    const ext = getExtension(candidate.imageUrl);
    const fileName = `${product.slug}.${ext}`;
    const filePath = path.join(outputDir, fileName);
    const publicPath = `/product-images/${fileName}`;

    try {
      await downloadFile(candidate.imageUrl, filePath);
    } catch {
      skipped += 1;
      continue;
    }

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

    const existingCandidate = await prisma.imageCandidate.findFirst({
      where: {
        productId: product.id,
        sourceUrl: candidate.imageUrl,
      },
      select: {
        id: true,
      },
    });

    const candidatePayload = {
      productId: product.id,
      sourceUrl: candidate.imageUrl,
      sourcePageUrl: candidate.pageUrl || null,
      attribution: [candidate.artist, candidate.credit].filter(Boolean).join(" | ") || null,
      licenseType: toLicenseType(candidate.license, candidate.usageTerms),
      status: "APPROVED" as const,
      reviewedById: admin?.id ?? null,
      reviewedAt: new Date(),
      reviewNotes: `Downloaded from Wikimedia Commons with allowed license (${candidate.license || candidate.usageTerms}).`,
    };

    if (existingCandidate) {
      await prisma.imageCandidate.update({
        where: { id: existingCandidate.id },
        data: candidatePayload,
      });
    } else {
      await prisma.imageCandidate.create({
        data: candidatePayload,
      });
    }

    attributions.push({
      productId: product.id,
      productName: product.name,
      localPath: publicPath,
      sourceImageUrl: candidate.imageUrl,
      sourcePageUrl: candidate.pageUrl,
      license: candidate.license,
      usageTerms: candidate.usageTerms,
      licenseUrl: candidate.licenseUrl,
      artist: candidate.artist,
      credit: candidate.credit,
    });

    success += 1;

    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  await fs.writeFile(
    path.join(outputDir, "attributions.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: "Wikimedia Commons API",
        success,
        skipped,
        items: attributions,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(`Commons image sync done. Success: ${success}, skipped: ${skipped}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
