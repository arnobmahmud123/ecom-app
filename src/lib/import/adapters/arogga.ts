import * as cheerio from "cheerio";

import type { ImportAdapter, StructuredMedicineRecord } from "@/lib/import/adapter";

const AROGGA_MEDICINE_CATEGORY_URL = "https://www.arogga.com/category/medicine";
const AROGGA_SEARCH_API_URL = "https://api.arogga.com/general/v3/search";
const AROGGA_MEDICINE_CATEGORY_ID = 6322;
const DISCOVERY_DELAY_MS = 150;
const REQUEST_TIMEOUT_MS = 20_000;
const DEFAULT_HEADERS = {
  "User-Agent": "ShasthoCareBD-Import/1.0 (+Arogga staged catalog sync)",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-BD,en;q=0.9",
};
const DOSAGE_FORM_TERMS = [
  "tablet",
  "capsule",
  "syrup",
  "suspension",
  "oral suspension",
  "oral solution",
  "solution",
  "powder",
  "granule",
  "drops",
  "spray",
  "cream",
  "ointment",
  "gel",
  "lotion",
  "suppository",
  "injection",
  "infusion",
  "sachet",
  "inhaler",
  "respules",
  "lozenge",
  "mouthwash",
  "shampoo",
  "soap",
];

const sectionPatterns: Array<{ key: keyof Pick<StructuredMedicineRecord, "indications" | "pharmacology" | "dosageAdministration" | "sideEffects" | "contraindications" | "interactions" | "pregnancyLactation" | "precautionsWarnings" | "storageConditions">; pattern: RegExp }> = [
  { key: "indications", pattern: /\bindications?\b/i },
  { key: "pharmacology", pattern: /\bpharmacology\b|\bmechanism of action\b/i },
  { key: "dosageAdministration", pattern: /\bdosage\b|\badministration\b|\bhow to use\b/i },
  { key: "sideEffects", pattern: /\bside effects?\b|\badverse reactions?\b/i },
  { key: "contraindications", pattern: /\bcontraindications?\b/i },
  { key: "interactions", pattern: /\binteractions?\b/i },
  { key: "pregnancyLactation", pattern: /\bpregnancy\b|\blactation\b/i },
  { key: "precautionsWarnings", pattern: /\bprecautions?\b|\bwarning\b/i },
  { key: "storageConditions", pattern: /\bstorage\b/i },
];

type AroggaProductPayload = {
  id?: number;
  p_id?: number;
  p_name?: string;
  p_type?: string;
  p_generic_id?: number;
  p_rx_req?: number;
  p_form?: string;
  p_strength?: string;
  p_meta_title?: string;
  p_meta_description?: string;
  p_short_description?: string;
  p_description?: {
    html?: string;
    generic?: {
      brief_description?: AroggaStructuredSection[];
      overview?: AroggaStructuredSection[];
      quick_tips?: string[];
      safety_advices?: AroggaSafetyAdvice[];
      g_brief_description_bn?: AroggaStructuredSection[];
      g_overview_bn?: AroggaStructuredSection[];
      g_quick_tips_bn?: string[];
      g_safety_advices_bn?: AroggaSafetyAdvice[];
    };
  };
  p_generic_name?: string;
  p_manufacturer?: string;
  p_brand_name?: string;
  p_product_tags?: string[];
  attachedFiles_p_images?: Array<{ src?: string; title?: string }>;
  p_brand?: {
    pb_name?: string;
  };
  pu?: Array<{ pu_label?: string; pu_is_base?: number }>;
};

type AroggaSearchItem = {
  id?: number;
  p_id?: number;
  p_type?: string;
};

type AroggaSearchResponse = {
  status?: string;
  total?: number;
  data?: AroggaSearchItem[];
};

type AroggaStructuredSection = {
  title?: string;
  content?: string | { tag?: string; list?: string[] };
};

type AroggaSafetyAdvice = {
  type?: string;
  tag?: string;
  content?: string;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanText(value?: string | null) {
  return value
    ?.replace(/\u00a0/g, " ")
    .replace(/\$\w{2,4}\b/g, " ")
    .replace(/[•✔]/g, " ")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMultilineText(value?: string | null) {
  if (!value) return undefined;

  return value
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\$\w{2,4}\b/g, " ")
    .replace(/[•✔]/g, " ")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

async function fetchHtml(url: string) {
  const response = await fetch(url, {
    headers: DEFAULT_HEADERS,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch Arogga URL (${response.status}): ${url}`);
  }

  return response.text();
}

async function fetchJson<T>(url: string) {
  const response = await fetch(url, {
    headers: {
      ...DEFAULT_HEADERS,
      Accept: "application/json,text/plain;q=0.9,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch Arogga API URL (${response.status}): ${url}`);
  }

  return (await response.json()) as T;
}

function extractProductUrlsFromListing(html: string) {
  const urls = new Set<string>();
  for (const match of html.matchAll(/href="(\/product\/\d+\/[^"]+)"/g)) {
    urls.add(new URL(match[1], "https://www.arogga.com").toString());
  }
  return [...urls];
}

function decodeNextFlightChunks(html: string) {
  const chunks: string[] = [];
  const pattern = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)<\/script>/g;

  for (const match of html.matchAll(pattern)) {
    try {
      chunks.push(JSON.parse(`"${match[1]}"`) as string);
    } catch {
      // ignore malformed chunks
    }
  }

  return chunks;
}

function extractJsonObjectAfterAnchor(chunk: string, anchor: string) {
  const anchorIndex = chunk.indexOf(anchor);
  if (anchorIndex < 0) return null;

  const start = chunk.indexOf("{", anchorIndex + anchor.length);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < chunk.length; index += 1) {
    const char = chunk[index];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === "\\") {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return chunk.slice(start, index + 1);
      }
    }
  }

  return null;
}

function extractProductPayload(html: string) {
  const chunks = decodeNextFlightChunks(html);
  const productChunk = chunks.find((chunk) => chunk.includes('"label":"Add To Cart","product":{'));
  if (!productChunk) return null;

  const productJson = extractJsonObjectAfterAnchor(productChunk, '"label":"Add To Cart","product":');
  if (!productJson) return null;

  try {
    return JSON.parse(productJson) as AroggaProductPayload;
  } catch {
    return null;
  }
}

function findDescriptionRoot($: cheerio.CheerioAPI) {
  const heading = $("h2")
    .filter((_, element) => cleanText($(element).text()) === "Product Description")
    .first();

  if (!heading.length) return null;

  const card = heading.closest("div.border");
  if (!card.length) return null;

  const content = card.find("div.mt-4").first();
  return content.length ? content : null;
}

function inferGenericName(productName: string | undefined, descriptionHtml?: string) {
  const cleanedProductName = cleanText(productName);
  if (!descriptionHtml) return undefined;

  const $ = cheerio.load(descriptionHtml);
  const firstHeading = cleanText($("h1, h2").first().text());
  if (!firstHeading) return undefined;

  const match = firstHeading.match(/\(([^)]+)\)/);
  if (match?.[1]) {
    return cleanText(match[1]);
  }

  if (cleanedProductName && firstHeading.startsWith(cleanedProductName)) {
    return cleanText(firstHeading.replace(cleanedProductName, "").replace(/^-+/, ""));
  }

  return undefined;
}

function extractGenericLabel($: cheerio.CheerioAPI) {
  const genericText = $("p, div")
    .map((_, element) => cleanText($(element).text()))
    .get()
    .find((text) => text?.startsWith("Generic: "));

  return cleanText(genericText?.replace(/^Generic:\s*/i, ""));
}

function inferStrength(productName?: string, productStrength?: string) {
  const explicit = cleanText(productStrength);
  if (explicit) return explicit;

  const match = cleanText(productName)?.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu|ml|%)(?:\s*\+\s*\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu|ml|%))*)/i);
  return cleanText(match?.[1]);
}

function inferDosageForm(product: AroggaProductPayload, packLabel?: string) {
  const direct = cleanText(product.p_form);
  if (direct) return direct;

  const baseUnit = product.pu?.find((unit) => unit.pu_is_base === 1)?.pu_label ?? product.pu?.[0]?.pu_label;
  const unitText = cleanText(baseUnit);
  if (unitText && DOSAGE_FORM_TERMS.some((term) => unitText.toLowerCase().includes(term))) {
    return unitText;
  }

  const packText = cleanText(packLabel);
  if (!packText) return undefined;

  const matchedTerm = DOSAGE_FORM_TERMS.find((term) => packText.toLowerCase().includes(term));
  return matchedTerm ? matchedTerm.replace(/\b\w/g, (char) => char.toUpperCase()) : undefined;
}

function stringifyStructuredContent(
  content: AroggaStructuredSection["content"] | undefined,
  brandName?: string,
) {
  if (!content) return undefined;

  if (typeof content === "string") {
    return normalizeMultilineText(content.replaceAll("__NAME__", brandName ?? "this medicine"));
  }

  const list = content.list?.map((item) => cleanText(item)).filter(Boolean) ?? [];
  const tag = cleanText(content.tag);
  const parts = [
    tag ? `${tag}:` : null,
    list.length ? list.join("\n") : null,
  ].filter(Boolean);

  return parts.length ? normalizeMultilineText(parts.join("\n")) : undefined;
}

function detectStructuredSectionKey(title?: string) {
  const cleanedTitle = cleanText(title);
  if (!cleanedTitle) return null;

  const matched = sectionPatterns.find((section) => section.pattern.test(cleanedTitle));
  if (matched) return matched.key;
  if (/\badult dose\b|\bchild dose\b/i.test(cleanedTitle)) return "dosageAdministration";
  if (/\buses of\b/i.test(cleanedTitle)) return "indications";
  if (/\bhow .* works\b|\bmode of action\b/i.test(cleanedTitle)) return "pharmacology";
  if (/\bintroduction\b/i.test(cleanedTitle)) return "description";
  return "description";
}

function appendStructuredSection(
  sections: Record<string, string[]>,
  key: string,
  value: string | undefined,
) {
  const normalized = normalizeMultilineText(value);
  if (!normalized) return;
  sections[key] = sections[key] ?? [];
  sections[key].push(normalized);
}

function buildStructuredSectionMap(product: AroggaProductPayload, brandName?: string) {
  const sections: Record<string, string[]> = {};
  const genericDescription = product.p_description?.generic;
  if (!genericDescription) return sections;

  for (const section of [...(genericDescription.brief_description ?? []), ...(genericDescription.overview ?? [])]) {
    const key = detectStructuredSectionKey(section.title);
    const content = stringifyStructuredContent(section.content, brandName);
    if (key) {
      appendStructuredSection(sections, key, content);
    }
  }

  if (genericDescription.quick_tips?.length) {
    appendStructuredSection(
      sections,
      "description",
      genericDescription.quick_tips
        .map((tip) => cleanText(tip)?.replaceAll("__NAME__", brandName ?? "this medicine"))
        .filter(Boolean)
        .join("\n"),
    );
  }

  if (genericDescription.safety_advices?.length) {
    const pregnancyAdvice: string[] = [];
    const precautionAdvice: string[] = [];

    for (const advice of genericDescription.safety_advices) {
      const label = [cleanText(advice.type), cleanText(advice.tag)].filter(Boolean).join(" - ");
      const content = cleanText(advice.content)?.replaceAll("__NAME__", brandName ?? "this medicine");
      const line = [label ? `${label}:` : null, content].filter(Boolean).join(" ");
      if (!line) continue;

      if (/pregnancy|breastfeeding|lactation/i.test(label)) {
        pregnancyAdvice.push(line);
      } else {
        precautionAdvice.push(line);
      }
    }

    if (pregnancyAdvice.length) {
      appendStructuredSection(sections, "pregnancyLactation", pregnancyAdvice.join("\n"));
    }
    if (precautionAdvice.length) {
      appendStructuredSection(sections, "precautionsWarnings", precautionAdvice.join("\n"));
    }
  }

  return sections;
}

function parseSectionMap(descriptionHtml?: string) {
  const sections: Record<string, string[]> = {};
  if (!descriptionHtml) return sections;

  const $ = cheerio.load(`<div id="root">${descriptionHtml}</div>`);
  const nodes = $("#root").children().toArray();
  let currentKey = "description";
  sections[currentKey] = [];

  for (const node of nodes) {
    const element = $(node);
    const tag = (node.tagName || "").toLowerCase();
    const text = normalizeMultilineText(element.text());
    if (!text) continue;

    if (["h2", "h3", "h4"].includes(tag)) {
      const matchedSection = sectionPatterns.find((section) => section.pattern.test(text));
      currentKey = matchedSection?.key ?? "description";
      sections[currentKey] = sections[currentKey] ?? [];
      continue;
    }

    sections[currentKey] = sections[currentKey] ?? [];
    sections[currentKey].push(text);
  }

  return sections;
}

function joinSection(sections: Record<string, string[]>, key: string) {
  const values = sections[key] ?? [];
  return values.length ? normalizeMultilineText(values.join("\n\n")) : undefined;
}

function getSourceExternalId(url: string, product?: AroggaProductPayload) {
  if (product?.id) return String(product.id);

  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);
    return parts[1] ?? `${parsed.hostname}${parsed.pathname}`;
  } catch {
    return url;
  }
}

function parsePriceText($: cheerio.CheerioAPI, selector: string) {
  const value = cleanText($(selector).first().text());
  if (!value) return undefined;
  return value.replace(/[^\d.]/g, "");
}

function buildPackAndPrice($: cheerio.CheerioAPI) {
  const packLabel = cleanText($(".product_single_label_generate").first().text());
  const price = parsePriceText($, ".product_single_price_generate");
  const mrp = parsePriceText($, ".product_single_mrp_generate");

  const parts = [packLabel, price ? `Sale price: BDT ${price}` : null, mrp ? `MRP: BDT ${mrp}` : null].filter(Boolean);
  return parts.length ? parts.join(" | ") : undefined;
}

function hasPrescriptionRequirement(product: AroggaProductPayload, html: string) {
  if (product.p_rx_req === 1) return true;
  if (product.p_product_tags?.some((tag) => /prescribed_medicine/i.test(tag))) return true;
  return /prescription required|upload prescription/i.test(html) && /product_tag_prescribed_medicine/i.test(html);
}

export async function discoverAroggaProductUrls(options: { maxPages?: number } = {}) {
  const maxPages = Math.max(1, options.maxPages ?? 800);
  const perPage = 100;
  const urls = new Set<string>();
  let totalPages = maxPages;

  try {
    for (let page = 1; page <= maxPages; page += 1) {
      const apiUrl = `${AROGGA_SEARCH_API_URL}?_type=web&_page=${page}&_perPage=${perPage}&_category_id=${AROGGA_MEDICINE_CATEGORY_ID}`;
      const payload = await fetchJson<AroggaSearchResponse>(apiUrl);

      if (page === 1 && typeof payload.total === "number" && payload.total > 0) {
        totalPages = Math.min(maxPages, Math.ceil(payload.total / perPage));
      }

      const discovered = (payload.data ?? [])
        .map((item) => item.p_id ?? item.id)
        .filter((id): id is number => Number.isFinite(id))
        .map((id) => `https://www.arogga.com/product/${id}`);

      if (!discovered.length) {
        break;
      }

      for (const url of discovered) {
        urls.add(url);
      }

      if (page >= totalPages) {
        break;
      }

      await wait(DISCOVERY_DELAY_MS);
    }
  } catch {
    // Fall back to SSR HTML extraction if the public API path changes.
    let consecutiveNoNewPages = 0;

    for (let page = 1; page <= maxPages; page += 1) {
      const pageUrl = `${AROGGA_MEDICINE_CATEGORY_URL}?page=${page}`;
      const html = await fetchHtml(pageUrl);
      const discovered = extractProductUrlsFromListing(html);
      const previousSize = urls.size;

      for (const url of discovered) {
        urls.add(url);
      }

      if (!discovered.length || urls.size === previousSize) {
        consecutiveNoNewPages += 1;
        if (consecutiveNoNewPages >= 3) {
          break;
        }
      } else {
        consecutiveNoNewPages = 0;
      }

      await wait(DISCOVERY_DELAY_MS);
    }
  }

  return [...urls];
}

export const aroggaAdapter: ImportAdapter = {
  sourceName: "AROGGA",
  async fetchAndParse(url: string): Promise<StructuredMedicineRecord> {
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const product = extractProductPayload(html);
    const descriptionRoot = findDescriptionRoot($);
    const descriptionHtml = descriptionRoot?.html() ?? undefined;
    const htmlSections = parseSectionMap(descriptionHtml);
    const brandName =
      cleanText($("h1").first().text()) ??
      cleanText(product?.p_name) ??
      cleanText($("meta[name='keywords']").attr("content")) ??
      cleanText($("title").text().replace(/price in bangladesh\s*\|\s*arogga/i, ""));
    const structuredSections = buildStructuredSectionMap(product ?? {}, brandName);
    const mergedSections = {
      ...structuredSections,
      ...htmlSections,
    };
    const companyName =
      cleanText($("meta[name='product:brand']").attr("content")) ??
      cleanText(product?.p_brand?.pb_name) ??
      cleanText(product?.p_brand_name) ??
      cleanText(product?.p_manufacturer) ??
      cleanText($("a[href^='/brand/'] span").last().text());
    const genericName =
      cleanText(product?.p_generic_name) ||
      extractGenericLabel($) ||
      inferGenericName(brandName, descriptionHtml);
    const packAndPrice = buildPackAndPrice($);
    const description =
      joinSection(mergedSections, "description") ??
      cleanText(product?.p_short_description) ??
      cleanText(product?.p_meta_description);
    const dosageForm = inferDosageForm(product ?? {}, packAndPrice);
    const strength = inferStrength(brandName, product?.p_strength);

    return {
      source: "AROGGA",
      sourceUrl: url,
      sourceExternalId: getSourceExternalId(url, product ?? undefined),
      brandName,
      genericName,
      strength,
      dosageForm,
      companyName,
      description,
      indications: joinSection(mergedSections, "indications"),
      pharmacology: joinSection(mergedSections, "pharmacology"),
      dosageAdministration: joinSection(mergedSections, "dosageAdministration"),
      sideEffects: joinSection(mergedSections, "sideEffects"),
      contraindications: joinSection(mergedSections, "contraindications"),
      interactions: joinSection(mergedSections, "interactions"),
      pregnancyLactation: joinSection(mergedSections, "pregnancyLactation"),
      precautionsWarnings: joinSection(mergedSections, "precautionsWarnings"),
      storageConditions: joinSection(mergedSections, "storageConditions"),
      packAndPrice,
      raw: {
        product,
        prescriptionRequired: hasPrescriptionRequirement(product ?? {}, html),
        price: parsePriceText($, ".product_single_price_generate") ?? null,
        mrp: parsePriceText($, ".product_single_mrp_generate") ?? null,
        packLabel: cleanText($(".product_single_label_generate").first().text()) ?? null,
        descriptionHtml: descriptionHtml ?? null,
        structuredDescription: product?.p_description?.generic ?? null,
      },
    };
  },
};
