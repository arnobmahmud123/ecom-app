export type CommonsCandidate = {
  imageUrl: string;
  pageUrl: string;
  title: string;
  license: string;
  usageTerms: string;
  licenseUrl?: string;
  artist?: string;
  credit?: string;
  licenseType: "PUBLIC_DOMAIN" | "CREATIVE_COMMONS" | "OTHER";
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

export function getImageExtension(url: string) {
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

export function toCommonsLicenseType(licenseRaw: string, usageRaw: string) {
  const value = `${licenseRaw} ${usageRaw}`.toLowerCase();
  if (value.includes("public domain") || value.includes("cc0")) return "PUBLIC_DOMAIN" as const;
  if (value.includes("creative commons") || value.includes("cc-by") || value.includes("cc by")) {
    return "CREATIVE_COMMONS" as const;
  }
  return "OTHER" as const;
}

export async function searchCommonsImages(query: string): Promise<CommonsCandidate[]> {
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

  return pages.flatMap((page) => {
    const info = page.imageinfo?.[0];
    if (!info) return [];

    const imageUrl = info.thumburl ?? info.url;
    if (!imageUrl) return [];

    const ext = getImageExtension(imageUrl);
    if (!["jpg", "png", "webp"].includes(ext)) return [];

    const license = stripHtml(info.extmetadata?.LicenseShortName?.value ?? "");
    const usageTerms = stripHtml(info.extmetadata?.UsageTerms?.value ?? "");
    if (!isAllowedLicense(license, usageTerms)) return [];

    return [
      {
        imageUrl,
        pageUrl: info.descriptionurl ?? "",
        title: page.title,
        license,
        usageTerms,
        licenseUrl: stripHtml(info.extmetadata?.LicenseUrl?.value ?? ""),
        artist: stripHtml(info.extmetadata?.Artist?.value ?? ""),
        credit: stripHtml(info.extmetadata?.Credit?.value ?? ""),
        licenseType: toCommonsLicenseType(license, usageTerms),
      },
    ];
  });
}

export function buildMedicineImageQueries(input: {
  productName: string;
  genericName?: string | null;
  dosageForm?: string | null;
}) {
  const core = input.genericName || input.productName;
  const form = input.dosageForm ?? "medicine";

  return [
    `${core} ${form}`,
    `${core} tablets`,
    `${core} capsules`,
    `${core} oral medicine`,
    `${input.productName} medicine`,
    `${form} blister pack medicine`,
  ];
}

export async function pickCommonsCandidate(input: {
  productName: string;
  genericName?: string | null;
  dosageForm?: string | null;
}) {
  const queries = buildMedicineImageQueries(input);

  for (const query of queries) {
    try {
      const results = await searchCommonsImages(query);
      if (!results.length) continue;

      const normalized = `${input.productName} ${input.genericName ?? ""}`.toLowerCase();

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

export async function buildCommonsFallbackPool() {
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
      const results = await searchCommonsImages(query);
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
