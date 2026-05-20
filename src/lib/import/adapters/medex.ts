import * as cheerio from "cheerio";

import type { ImportAdapter, StructuredMedicineRecord } from "@/lib/import/adapter";

const DEFAULT_USER_AGENT = "ShasthoCareBD-Bot/1.0 (+import review queue; rate-limited metadata sync)";

function extractText($: cheerio.CheerioAPI, selectors: string[]) {
  for (const selector of selectors) {
    const value = $(selector).first().text().replace(/\s+/g, " ").trim();
    if (value) return value;
  }
  return undefined;
}

function extractFromLabel($: cheerio.CheerioAPI, labelRegex: RegExp) {
  const blocks = $(".ac-body, .brand-detail, .brand-details, body").text().replace(/\s+/g, " ");
  const match = blocks.match(labelRegex);
  return match?.[1]?.trim();
}

function parseSectionText($: cheerio.CheerioAPI, sectionId: string) {
  const section = $(`#${sectionId}`).first();
  if (!section.length) return undefined;
  const body = section.nextAll(".ac-body").first();
  const text = body.text().replace(/\s+/g, " ").trim();
  return text || undefined;
}

function toAbsoluteUrl(value: string | undefined, sourceUrl: string) {
  if (!value) return undefined;
  try {
    return new URL(value, sourceUrl).toString();
  } catch {
    return value;
  }
}

function makeRequest(url: string) {
  const cookie = process.env.MEDEX_COOKIE;
  return fetch(url, {
    headers: {
      "User-Agent": DEFAULT_USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-BD,en;q=0.9",
      ...(cookie ? { Cookie: cookie } : {}),
    },
  });
}

function getSourceExternalId(url: string) {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const idIndex = parts.findIndex((item) => /^\d+$/.test(item));
    if (idIndex >= 0) return parts[idIndex];
    return `${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return url;
  }
}

async function fetchHtml(url: string) {
  const res = await makeRequest(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch MedEx URL (${res.status}): ${url}`);
  }
  const html = await res.text();

  const challengeDetected =
    res.url.includes("/captcha-challenge") ||
    /<title>\s*Security Check\s*\|\s*MedEx\s*<\/title>/i.test(html) ||
    /our system noticed some unusual traffic/i.test(html) ||
    /captcha-verify|cf-challenge/i.test(html);

  if (challengeDetected) {
    throw new Error(
      "MedEx CAPTCHA challenge encountered. Re-run with a verified session cookie via MEDEX_COOKIE after manual browser verification.",
    );
  }

  return html;
}

function parsePackAndPrice($: cheerio.CheerioAPI) {
  const lines = $(".package-container")
    .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
    .get()
    .filter(Boolean);

  if (!lines.length) return undefined;
  return lines.join(" | ");
}

function parsePackagingImage($: cheerio.CheerioAPI, sourceUrl: string) {
  const directLink =
    $(".mp-trigger[href*='/storage/images/packaging/']").first().attr("href") ??
    $("a[href*='/storage/images/packaging/']").first().attr("href");
  const deferredImage = $("img.img-defer[data-src*='/storage/images/packaging/']").first().attr("data-src");
  const fallbackImage = $("img[src*='/storage/images/packaging/']").first().attr("src");
  const raw = directLink ?? deferredImage ?? fallbackImage;
  return toAbsoluteUrl(raw, sourceUrl);
}

export const medexAdapter: ImportAdapter = {
  sourceName: "MEDEX",
  async fetchAndParse(url: string): Promise<StructuredMedicineRecord> {
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);

    const brandTitle = $("h1.page-heading-1-l.brand").first();
    const dosageFromTitle = brandTitle.find("small.h1-subtitle").first().text().replace(/\s+/g, " ").trim();
    const brandName = brandTitle
      .clone()
      .children("small")
      .remove()
      .end()
      .text()
      .replace(/\s+/g, " ")
      .trim();
    const titleFallback = extractText($, ["h1", ".page-title", ".brand-title"]);

    const genericName =
      extractText($, ["div[title='Generic Name'] a", ".generic-name", ".brand-generic", "[data-generic]"]) ??
      extractFromLabel($, /Generic\s*:\s*([^\n]+)/i);

    const strength =
      extractText($, ["div[title='Strength']", ".strength", ".brand-strength", "[data-strength]"]) ??
      extractFromLabel($, /Strength\s*:\s*([^\n]+)/i);

    const dosageForm =
      (dosageFromTitle || undefined) ??
      extractText($, [".h1-subtitle[title='Dosage Form']", ".dosage-form", ".dosage", "[data-dosage-form]"]) ??
      extractFromLabel($, /Dosage\s*Form\s*:\s*([^\n]+)/i);

    const companyName =
      extractText($, ["div[title='Manufactured by'] a", ".company-name", ".manufacturer", "[data-company]"]) ??
      extractFromLabel($, /(Manufactured by|Company)\s*:\s*([^\n]+)/i)?.split(":").pop()?.trim();

    const indications = parseSectionText($, "indications") ??
      extractText($, [".indications", "[data-indications]"]) ??
      extractFromLabel($, /Indications\s*:\s*([^\n]+)/i);

    const pharmacology = parseSectionText($, "pharmacology");
    const dosageAdministration = parseSectionText($, "dosage");
    const sideEffects = parseSectionText($, "side-effects") ?? parseSectionText($, "side-effects-and-adverse-reactions");
    const contraindications = parseSectionText($, "contraindications");
    const interactions = parseSectionText($, "interaction");
    const pregnancyLactation = parseSectionText($, "pregnancy-lactation");
    const precautionsWarnings = parseSectionText($, "precautions-warnings");
    const therapeuticClass = parseSectionText($, "therapeutic-class");
    const storageConditions = parseSectionText($, "storage-conditions");

    const packAndPrice = parsePackAndPrice($) ??
      extractText($, [".pack-size", ".package-price", "[data-pack-price]"]) ??
      extractFromLabel($, /(Pack|Unit)\s*:\s*([^\n]+)/i)?.split(":").pop()?.trim();

    const imageUrl = parsePackagingImage($, url);

    return {
      source: "MEDEX",
      sourceUrl: url,
      sourceExternalId: getSourceExternalId(url),
      brandName: brandName || titleFallback,
      genericName,
      strength,
      dosageForm,
      companyName,
      indications,
      packAndPrice,
      imageUrl,
      pharmacology,
      dosageAdministration,
      sideEffects,
      contraindications,
      interactions,
      pregnancyLactation,
      precautionsWarnings,
      therapeuticClass,
      storageConditions,
      raw: {
        title: titleFallback,
        sourceExternalId: getSourceExternalId(url),
        sections: {
          indications,
          pharmacology,
          dosageAdministration,
          sideEffects,
          contraindications,
          interactions,
          pregnancyLactation,
          precautionsWarnings,
          therapeuticClass,
          storageConditions,
        },
      },
    };
  },
};

export function makeSourceKey(url: string) {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return url;
  }
}

function extractBrandUrlsFromPage($: cheerio.CheerioAPI, pageUrl: string) {
  const urls = new Set<string>();

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;

    const absolute = toAbsoluteUrl(href, pageUrl);
    if (!absolute) return;

    try {
      const parsed = new URL(absolute);
      if (parsed.hostname !== "medex.com.bd") return;
      if (!/^\/brands\/\d+\/[^/]+/i.test(parsed.pathname)) return;
      parsed.hash = "";
      urls.add(parsed.toString());
    } catch {
      // ignore malformed href
    }
  });

  return [...urls];
}

function getNextPageUrl($: cheerio.CheerioAPI, pageUrl: string) {
  const nextHref =
    $("a[rel='next']").attr("href") ??
    $(".pagination a[aria-label*='Next']").attr("href") ??
    $(".pagination .page-item:last-child a.page-link").attr("href");

  return toAbsoluteUrl(nextHref, pageUrl);
}

async function discoverAlphabetKeys() {
  const html = await fetchHtml("https://medex.com.bd/brands");
  const $ = cheerio.load(html);

  const keys = new Set<string>();
  $("a[href*='/brands?alpha=']").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const absolute = toAbsoluteUrl(href, "https://medex.com.bd/brands");
      if (!absolute) return;
      const parsed = new URL(absolute);
      const alpha = parsed.searchParams.get("alpha");
      if (alpha) keys.add(alpha.toLowerCase());
    } catch {
      // ignore invalid alphadex links
    }
  });

  if (!keys.size) {
    "abcdefghijklmnopqrstuvwxyz".split("").forEach((value) => keys.add(value));
  }

  return [...keys];
}

export async function discoverMedexBrandUrls(options?: {
  limit?: number;
  alphaKeys?: string[];
  delayMs?: number;
  herbal?: boolean;
}) {
  const limit = Math.max(1, Math.min(options?.limit ?? 1000, 5000));
  const delayMs = Math.max(250, Math.min(options?.delayMs ?? 700, 6000));
  const herbal = options?.herbal ?? false;
  const alphaKeys = options?.alphaKeys?.length ? options.alphaKeys : await discoverAlphabetKeys();

  const seen = new Set<string>();
  const discovered: string[] = [];

  for (const alpha of alphaKeys) {
    if (discovered.length >= limit) break;

    let pageUrl = new URL("https://medex.com.bd/brands");
    pageUrl.searchParams.set("alpha", alpha.toLowerCase());
    if (herbal) {
      pageUrl.searchParams.set("herbal", "1");
    }

    while (pageUrl && discovered.length < limit) {
      const html = await fetchHtml(pageUrl.toString());
      const $ = cheerio.load(html);
      const batchUrls = extractBrandUrlsFromPage($, pageUrl.toString());

      for (const brandUrl of batchUrls) {
        if (seen.has(brandUrl)) continue;
        seen.add(brandUrl);
        discovered.push(brandUrl);
        if (discovered.length >= limit) break;
      }

      if (discovered.length >= limit) break;

      const nextUrl = getNextPageUrl($, pageUrl.toString());
      if (!nextUrl) break;
      pageUrl = new URL(nextUrl);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  return discovered.slice(0, limit);
}
