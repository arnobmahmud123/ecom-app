import https from "node:https";

import * as cheerio from "cheerio";
import slugify from "slugify";

import type { ImportAdapter, StructuredMedicineRecord } from "@/lib/import/adapter";
import { getBeximcoCatalog, type BeximcoCatalogRecord } from "@/lib/import/adapters/beximco-ddp";

export type BangladeshManufacturerSource =
  | "SQUARE"
  | "INCEPTA"
  | "ACME"
  | "ESKAYEF"
  | "DRUG_INTL"
  | "RENATA"
  | "BEXIMCO"
  | "ACI";

type LabeledSectionKey =
  | "description"
  | "composition"
  | "indications"
  | "pharmacology"
  | "dosageAdministration"
  | "sideEffects"
  | "contraindications"
  | "interactions"
  | "pregnancyLactation"
  | "precautionsWarnings"
  | "therapeuticClass"
  | "storageConditions"
  | "packAndPrice";

type DrugTradeRecord = {
  MEDICINE_ID: string;
  MEDICINE_NAME: string;
  PRODUCT_FET_PHOTO?: string | null;
  MEDICINE_IMAGES?: string[] | null;
};

type DrugDetailRecord = {
  MEDICINE_ID: string | null;
  MEDICINE_NAME: string | null;
  MEDICINE_DESC: string | null;
  STRENGTH: string | null;
  TH_GRP_ID: string | null;
  UOM_NAME: string | null;
  MEDICINE_IMAGES?: string[] | null;
  INSERT_FILE?: string | null;
};

type RenataProductRecord = {
  name?: string;
  registered?: string;
  genereicName?: string;
  therapeuticSegment?: string;
  strengths?: string;
  dosageForm?: string;
  packSize?: string;
  image?: string[];
};

const DISCOVERY_DELAY_MS = 150;
const DEFAULT_HEADERS = {
  "User-Agent": "ShasthoCareBD-Import/1.0 (+Bangladesh manufacturer catalog sync)",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-BD,en;q=0.9",
};
const DEFAULT_JSON_HEADERS = {
  "User-Agent": DEFAULT_HEADERS["User-Agent"],
  Accept: "application/json,text/plain,*/*",
  "Accept-Language": DEFAULT_HEADERS["Accept-Language"],
};
const ALPHA_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const INCEPTA_TRADE_CHARS = ALPHA_CHARS;
const SQUARE_TRADE_CHARS = ["1", "5", ...ALPHA_CHARS.filter((char) => char !== "J")];
const DRUG_TRADE_CHARS = ALPHA_CHARS;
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
  "drop",
  "spray",
  "nasal spray",
  "eye drops",
  "eyedrops",
  "cream",
  "ointment",
  "gel",
  "lotion",
  "suppository",
  "injection",
  "iv injection",
  "iv infusion",
  "infusion",
  "sachet",
  "inhaler",
  "respules",
  "oral paste",
  "lozenge",
  "mouthwash",
  "shampoo",
  "soap",
  "powder for suspension",
  "metered dose inhaler",
  "hfa inhaler",
  "nasal drop",
  "dropper",
];
const DRUG_ADMIN_BASE = "https://admin.drug-international.com";
const DRUG_PUBLIC_BASE = "https://www.drug-international.com/en/products";
const ACME_BRAND_INDEX_URL = "https://www.acmeglobal.com/products/pharmaceuticals/brand/";
const SKF_PRODUCTS_URL = "https://www.skfbd.com/products";
const RENATA_PRODUCTS_URL = "https://renata-ltd.com/products";
const BEXIMCO_SITE_URL = "https://www.beximcopharma.com/";
const BEXIMCO_PRODUCT_BASE_URL = "https://www.beximcopharma.com/products/brand-details/";
const ACI_PRODUCTS_URL = "https://www.acipharma.net/products";
const ACI_COMPANY_NAME = "ACI Limited";
const BEXIMCO_COMPANY_NAME = "Beximco Pharmaceuticals Ltd.";
const RENATA_COMPANY_NAME = "Renata PLC";
const labelPatterns: Array<{ key: LabeledSectionKey; pattern: RegExp }> = [
  { key: "description", pattern: /^(description|overview)\s*:?[\s-]*/i },
  { key: "composition", pattern: /^(composition|presentation)\s*:?[\s-]*/i },
  { key: "indications", pattern: /^(indication|indications)\s*:?[\s-]*/i },
  { key: "pharmacology", pattern: /^(pharmacology|mechanism of action)\s*:?[\s-]*/i },
  { key: "dosageAdministration", pattern: /^(dosage and administration|dosage administration|dosage & administration|administration|dose and administration)\s*:?[\s-]*/i },
  { key: "sideEffects", pattern: /^(side effects|adverse reactions|undesirable effects)\s*:?[\s-]*/i },
  { key: "contraindications", pattern: /^(contraindication|contraindications)\s*:?[\s-]*/i },
  { key: "interactions", pattern: /^(drug interactions|interaction|interactions)\s*:?[\s-]*/i },
  { key: "pregnancyLactation", pattern: /^(use in pregnancy(?: and lactation)?|use in pregnancy & lactation|pregnancy and lactation|pregnancy & lactation|lactation)\s*:?[\s-]*/i },
  { key: "precautionsWarnings", pattern: /^(precaution|precautions|warnings|warning)\s*:?[\s-]*/i },
  { key: "therapeuticClass", pattern: /^(therapeutic class|therapeutic group|therapeutics class)\s*:?[\s-]*/i },
  { key: "storageConditions", pattern: /^(storage|storage conditions?)\s*:?[\s-]*/i },
  { key: "packAndPrice", pattern: /^(packing|pack|commercial pack|pack size|price|preparation)\s*:?[\s-]*/i },
];
let drugTherapeuticGroupMapPromise: Promise<Map<string, string>> | null = null;
let renataCatalogPromise: Promise<RenataProductRecord[]> | null = null;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function cleanText(value?: string | null) {
  return value
    ?.replace(/\u00a0/g, " ")
    .replace(/â€¢/g, "•")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMultilineText(value?: string | null) {
  if (!value) return undefined;

  return value
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/â€¢/g, "•")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function stripOuterParentheses(value?: string | null) {
  return cleanText(value)?.replace(/^\(+|\)+$/g, "").trim();
}

function toAbsoluteUrl(value: string | undefined, sourceUrl: string) {
  if (!value) return undefined;

  try {
    return new URL(value, sourceUrl).toString();
  } catch {
    return undefined;
  }
}

function toDrugAdminAssetUrl(value?: string | null) {
  const cleaned = value?.replace(/^\/+/, "").trim();
  return cleaned ? `${DRUG_ADMIN_BASE}/${cleaned}` : undefined;
}

function getSourceExternalId(url: string) {
  try {
    const parsed = new URL(url);
    const pid = parsed.searchParams.get("pid");
    if (pid) return pid;
    const brand = parsed.searchParams.get("brand");
    if (brand) return brand;

    const lastSegment = parsed.pathname.split("/").filter(Boolean).at(-1);
    if (lastSegment) return decodeURIComponent(lastSegment);

    return `${parsed.hostname}${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

function browserLikeAciHeaders(url: string) {
  const parsed = new URL(url);

  return {
    Host: parsed.hostname,
    Connection: "keep-alive",
    "Cache-Control": "max-age=0",
    "sec-ch-ua": '"Chromium";v="134", "Not:A-Brand";v="24", "Google Chrome";v="134"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"macOS"',
    "Upgrade-Insecure-Requests": "1",
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Sec-Fetch-Site": "cross-site",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-User": "?1",
    "Sec-Fetch-Dest": "document",
    Referer: "https://www.google.com/",
    "Accept-Encoding": "identity",
    "Accept-Language": "en-US,en;q=0.9,bn-BD;q=0.8",
  };
}

function uniqueValues(values: Array<string | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

function extractStrength(text?: string | null) {
  if (!text) return undefined;

  const matches = uniqueValues(
    [...text.matchAll(/\b\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|iu|units|%)(?:\/[0-9]+(?:\.[0-9]+)?\s?(?:ml|g))?/gi)].map((match) =>
      cleanText(match[0]),
    ),
  );

  if (matches.length === 1) return matches[0];
  if (matches.length > 1 && matches.length <= 4) return matches.join(" / ");
  return undefined;
}

function extractDosageForm(text?: string | null) {
  if (!text) return undefined;

  const haystack = text.toLowerCase();
  const matches = uniqueValues(
    DOSAGE_FORM_TERMS.filter((term) => haystack.includes(term)).map((term) =>
      term
        .split(/\s+/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" "),
    ),
  );

  if (matches.length === 1) return matches[0];
  if (matches.length > 1 && matches.length <= 3) return matches.join(" / ");
  return undefined;
}

function decodeEscapedHtml(value: string) {
  let decoded = value;

  for (let iteration = 0; iteration < 2; iteration += 1) {
    decoded = decoded
      .replace(/\\r\\n/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, " ")
      .replace(/\\u003c/g, "<")
      .replace(/\\u003e/g, ">")
      .replace(/\\u0026/g, "&")
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'")
      .replace(/\\\\/g, "\\");
  }

  return decoded;
}

function extractTextBlocksFromHtmlFragment(value?: string | null) {
  if (!value) return [];

  const decoded = decodeEscapedHtml(value);
  const $ = cheerio.load(`<div id="fragment">${decoded}</div>`);
  $("script, style, o\\:p").remove();

  const blocks = $("#fragment")
    .find("h1, h2, h3, h4, h5, h6, p, li")
    .map((_, element) => cleanText($(element).text()))
    .get()
    .filter((item): item is string => Boolean(item));

  if (blocks.length) return blocks;

  const plainText = cleanText($("#fragment").text());
  return plainText ? [plainText] : [];
}

function extractTextFromHtmlFragment(value?: string | null) {
  const blocks = extractTextBlocksFromHtmlFragment(value);
  return blocks.length ? blocks.join("\n") : undefined;
}

function parseLabeledTextBlocks(blocks: string[]) {
  const sections: Partial<Record<LabeledSectionKey, string[]>> = {};
  let currentKey: LabeledSectionKey | null = null;

  for (const block of blocks) {
    const matched = labelPatterns.find(({ pattern }) => pattern.test(block));

    if (matched) {
      const value = cleanText(block.replace(matched.pattern, ""));
      currentKey = matched.key;
      if (value) {
        sections[currentKey] = [...(sections[currentKey] ?? []), value];
      }
      continue;
    }

    if (currentKey) {
      sections[currentKey] = [...(sections[currentKey] ?? []), block];
      continue;
    }

    sections.description = [...(sections.description ?? []), block];
  }

  return Object.fromEntries(
    Object.entries(sections).map(([key, values]) => [key, normalizeMultilineText(values?.join("\n"))]),
  ) as Partial<Record<LabeledSectionKey, string>>;
}

function mapSectionValue(sections: Record<string, string>, candidates: string[]) {
  for (const key of candidates) {
    if (sections[key]) return sections[key];
  }
  return undefined;
}

function buildCatalogDescription(record: {
  brandName?: string;
  genericName?: string;
  strength?: string;
  dosageForm?: string;
  therapeuticClass?: string;
  companyName?: string;
  indications?: string;
  description?: string;
  storageConditions?: string;
}) {
  if (record.description && record.description.trim().length > 30) {
    return normalizeMultilineText(record.description);
  }

  const fragments = [
    record.brandName,
    record.genericName ? `${record.genericName}` : undefined,
    record.strength,
    record.dosageForm,
    record.companyName ? `by ${record.companyName}` : undefined,
  ].filter(Boolean);

  const summary = fragments.length ? `${fragments.join(" • ")}.` : undefined;
  const therapeutic = record.therapeuticClass ? `Therapeutic class: ${record.therapeuticClass}.` : undefined;
  const indication = record.indications ? `Used for: ${record.indications}.` : undefined;
  const storage = record.storageConditions ? `Storage: ${record.storageConditions}.` : undefined;

  return normalizeMultilineText([summary, therapeutic, indication, storage].filter(Boolean).join(" "));
}

function collectProductUrls($: cheerio.CheerioAPI, pageUrl: string) {
  const urls = new Set<string>();

  $("a[href*='product-details.php?pid=']").each((_, element) => {
    const href = $(element).attr("href");
    const absolute = toAbsoluteUrl(href, pageUrl);
    if (!absolute) return;
    urls.add(absolute);
  });

  return [...urls];
}

function extractSquareSections($: cheerio.CheerioAPI) {
  const sections: Record<string, string> = {};

  $(".prodetails p").each((_, element) => {
    const node = $(element);
    const label = cleanText(node.find("span.pagtitle, span.pagtitle1").first().text())?.replace(/:$/, "");
    if (!label) return;

    const clone = node.clone();
    clone.find("span.pagtitle, span.pagtitle1").remove();
    const text = normalizeMultilineText(extractTextFromHtmlFragment(clone.html()) ?? clone.text());
    if (!text) return;

    sections[label] = text;
  });

  return sections;
}

function extractInceptaSections($: cheerio.CheerioAPI) {
  const sections: Record<string, string> = {};

  $(".prdDetails > div").each((_, element) => {
    const node = $(element);
    const title = cleanText(node.find("h3").first().text());
    if (!title) return;

    const clone = node.clone();
    clone.find("h3").remove();
    const text = normalizeMultilineText(extractTextFromHtmlFragment(clone.html()) ?? clone.text());
    if (!text) return;

    sections[title] = text;
  });

  return sections;
}

function extractAcmeSections($: cheerio.CheerioAPI) {
  const sections: Record<string, string> = {};

  $(".acme_tr_details h3").each((_, element) => {
    const title = cleanText($(element).text());
    if (!title) return;

    const values: string[] = [];
    let cursor = $(element).next();

    while (cursor.length && cursor[0]?.tagName !== "h3") {
      const text = normalizeMultilineText(extractTextFromHtmlFragment(cursor.html()) ?? cursor.text());
      if (text) values.push(text);
      cursor = cursor.next();
    }

    if (values.length) {
      sections[title] = values.join("\n");
    }
  });

  return sections;
}

function parseStrengthWithUnit(strength?: string | null, unit?: string | null) {
  const rawStrength = strength?.split(",").map((item) => cleanText(item)).filter(Boolean) ?? [];
  const cleanedUnit = cleanText(unit);
  if (!rawStrength.length) return undefined;

  const values = rawStrength.map((item) => {
    if (!cleanedUnit) return item!;
    if (new RegExp(`\\b${cleanedUnit}\\b`, "i").test(item!)) return item!;
    return `${item} ${cleanedUnit}`;
  });

  return values.join(" / ");
}

async function fetchHtml(url: string) {
  const response = await fetch(url, {
    headers: DEFAULT_HEADERS,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL (${response.status}): ${url}`);
  }

  return response.text();
}

async function fetchHtmlWithBrowserHeaders(url: string) {
  return new Promise<string>((resolve, reject) => {
    const parsed = new URL(url);
    const request = https.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        path: `${parsed.pathname}${parsed.search}`,
        method: "GET",
        headers: browserLikeAciHeaders(url),
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          if ((response.statusCode ?? 500) >= 400) {
            reject(new Error(`Failed to fetch HTML (${response.statusCode}): ${url}`));
            return;
          }

          resolve(body);
        });
      },
    );

    request.on("error", reject);
    request.end();
  });
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: DEFAULT_JSON_HEADERS,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch JSON (${response.status}): ${url}`);
  }

  return response.json() as Promise<T>;
}

function parseRenataTherapeuticSegment(value?: string | null) {
  const cleaned = cleanText(value);
  if (!cleaned) {
    return {
      indications: undefined,
      therapeuticClass: undefined,
    };
  }

  const match = cleaned.match(/^(.*?)(?:\s*\(([^()]+)\))?$/);
  const indications = cleanText(match?.[1] ?? cleaned)?.replace(/,\s*$/, "");
  const therapeuticClass = cleanText(match?.[2]);

  return {
    indications: indications || undefined,
    therapeuticClass: therapeuticClass || undefined,
  };
}

function normalizeAciSectionText(value?: string | null, label?: string) {
  const normalized = normalizeMultilineText(value);
  if (!normalized) return undefined;
  if (!label) return normalized;

  return normalizeMultilineText(normalized.replace(new RegExp(`^${label}\\s*`, "i"), ""));
}

function extractAciSections($: cheerio.CheerioAPI) {
  return {
    overview: normalizeAciSectionText($("#p-overview").first().text(), "Description"),
    indications: normalizeAciSectionText($("#p-indications").first().text(), "Indications"),
    dosageAdministration: normalizeAciSectionText($("#p-dose").first().text(), "Dosage and administration"),
    pregnancyLactation: normalizeAciSectionText($("#p-pregnant").first().text(), "Use in pregnancy & lactation"),
    precautionsWarnings: normalizeAciSectionText($("#p-precautions").first().text(), "Precautions"),
    sideEffects: normalizeAciSectionText($("#p-s-effects").first().text(), "Side effects"),
    contraindications: normalizeAciSectionText($("#p-contra").first().text(), "Contraindications"),
    interactions: normalizeAciSectionText($("#p-d-i").first().text(), "Drug interactions"),
    presentation: normalizeAciSectionText($("#p-presentation").first().text(), "Presentation"),
    packageQuantities: normalizeAciSectionText($("#p-p-q").first().text(), "Package quantities"),
    storageConditions:
      normalizeAciSectionText($("#p-p-p").first().text(), "Pharmaceutical precautions") ??
      normalizeAciSectionText($("#p-p-q").first().text(), "Package quantities"),
  };
}

async function getRenataCatalog() {
  if (!renataCatalogPromise) {
    renataCatalogPromise = (async () => {
      const html = await fetchHtml(RENATA_PRODUCTS_URL);
      const $ = cheerio.load(html);
      const indexBundleSrc = $("script[src*='/assets/index-']").last().attr("src");
      const indexBundleUrl = toAbsoluteUrl(indexBundleSrc, RENATA_PRODUCTS_URL);

      if (!indexBundleUrl) {
        throw new Error("Unable to locate the Renata main application bundle.");
      }

      const indexBundle = await fetchHtml(indexBundleUrl);
      const chunkMatch = indexBundle.match(/GenericProducts-[A-Za-z0-9_-]+\.js/);
      if (!chunkMatch) {
        throw new Error("Unable to locate the Renata product catalog chunk.");
      }

      const productChunkUrl = new URL(`/assets/${chunkMatch[0]}`, RENATA_PRODUCTS_URL).toString();
      const chunk = await fetchHtml(productChunkUrl);
      const arrayStart = chunk.indexOf("LE=[");
      const arrayEnd = chunk.indexOf("],bE=[");
      if (arrayStart === -1 || arrayEnd === -1) {
        throw new Error("Unable to locate the Renata Bangladesh catalog array.");
      }

      const arrayText = chunk.slice(arrayStart + 3, arrayEnd + 1);
      const assetVarMap = new Map<string, string>();
      for (const match of chunk.matchAll(/([A-Za-z_$][\w$]*)="([^"\\]+\.(?:jpg|jpeg|png|webp|svg))"/g)) {
        const variableName = match[1];
        const assetUrl = toAbsoluteUrl(match[2], productChunkUrl);
        if (assetUrl) {
          assetVarMap.set(variableName, assetUrl);
        }
      }

      const importStatements = [...chunk.slice(0, 4000).matchAll(/import\{([^}]+)\}from"([^"]+)"/g)];
      for (const statement of importStatements) {
        const importSpec = statement[1];
        const importUrl = toAbsoluteUrl(statement[2], productChunkUrl);
        if (!importUrl) continue;

        const importedModule = await fetchHtml(importUrl);
        const importedAssetMap = new Map<string, string>();
        for (const match of importedModule.matchAll(/([A-Za-z_$][\w$]*)="([^"\\]+\.(?:jpg|jpeg|png|webp|svg))"/g)) {
          const exportName = match[1];
          const assetUrl = toAbsoluteUrl(match[2], importUrl);
          if (assetUrl) {
            importedAssetMap.set(exportName, assetUrl);
          }
        }

        for (const rawItem of importSpec.split(",")) {
          const [importedName, localName] = rawItem.split(/\s+as\s+/).map((value) => value.trim());
          if (!importedName || !localName || assetVarMap.has(localName)) continue;

          const importedAsset = importedAssetMap.get(importedName);
          if (importedAsset) {
            assetVarMap.set(localName, importedAsset);
          }
        }
      }

      const imageMapMatch = chunk.slice(0, arrayStart).match(/([A-Za-z_$][\w$]*)=\{((?:image\d+:[A-Za-z_$][\w$]*,?)+)\},?$/);
      if (!imageMapMatch) {
        throw new Error("Unable to resolve the Renata image asset map.");
      }

      const objectEntries = imageMapMatch[2].split(",").filter(Boolean);
      const imageMap: Record<string, string> = {};
      for (const entry of objectEntries) {
        const [key, variableName] = entry.split(":");
        const assetUrl = assetVarMap.get(variableName);
        if (key && assetUrl) {
          imageMap[key] = assetUrl;
        }
      }

      const parameterNames = ["e", ...assetVarMap.keys()];
      const parameterValues = [imageMap, ...assetVarMap.values()];
      const records = Function(...parameterNames, `return ${arrayText};`)(...parameterValues) as RenataProductRecord[];

      return records.filter(
        (item) => cleanText(item.registered)?.toLowerCase() === "bangladesh" && isLikelyRenataHumanProduct(item),
      );
    })();
  }

  return renataCatalogPromise;
}

function getRenataProductSourceUrl(name: string) {
  const slug = slugify(name, { lower: true, strict: true }) || `renata-${Math.abs(name.length)}`;
  return `${RENATA_PRODUCTS_URL}?brand=${encodeURIComponent(slug)}`;
}

function isLikelyRenataHumanProduct(record: RenataProductRecord) {
  const haystack = [record.name, record.genereicName, record.therapeuticSegment, record.packSize, record.dosageForm]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const excludedTerms = [
    "ifc",
    "bolus",
    "broiler",
    "poultry",
    "cattle",
    "livestock",
    "growout",
    "aqua",
    "aquaculture",
    "feed",
    "veterinary",
    "vaccine",
  ];

  return !excludedTerms.some((term) => haystack.includes(term));
}

async function getDrugTherapeuticGroupMap() {
  if (!drugTherapeuticGroupMapPromise) {
    drugTherapeuticGroupMapPromise = (async () => {
      const response = await fetchJson<{
        therapiticGroupProduct?: Array<{ TH_GRP_ID?: string | null; TH_GRP_NAME?: string | null }>;
      }>(`${DRUG_ADMIN_BASE}/api/GetProductNameByClass`);
      const map = new Map<string, string>();

      for (const item of response.therapiticGroupProduct ?? []) {
        const key = cleanText(item.TH_GRP_ID);
        const value = cleanText(item.TH_GRP_NAME);
        if (key && value && !map.has(key)) {
          map.set(key, value);
        }
      }

      return map;
    })();
  }

  return drugTherapeuticGroupMapPromise;
}

export async function discoverSquareProductUrls() {
  const urls = new Set<string>();

  for (const char of SQUARE_TRADE_CHARS) {
    const pageUrl = `https://www.squarepharma.com.bd/products-by-tradename.php?type=pharma&char=${encodeURIComponent(char)}`;
    const html = await fetchHtml(pageUrl);
    const $ = cheerio.load(html);

    collectProductUrls($, pageUrl).forEach((url) => urls.add(url));
    await wait(DISCOVERY_DELAY_MS);
  }

  return [...urls].sort();
}

export async function discoverInceptaProductUrls() {
  const urls = new Set<string>();

  for (const char of INCEPTA_TRADE_CHARS) {
    const pageUrl = `https://www.inceptapharma.com/products-by-trade-name.php?char=${encodeURIComponent(char)}`;
    const html = await fetchHtml(pageUrl);
    const $ = cheerio.load(html);

    collectProductUrls($, pageUrl).forEach((url) => urls.add(url));
    await wait(DISCOVERY_DELAY_MS);
  }

  return [...urls].sort();
}

export async function discoverAcmeProductUrls() {
  const html = await fetchHtml(ACME_BRAND_INDEX_URL);
  const $ = cheerio.load(html);
  const urls = new Set<string>();

  $("option[value*='https://www.acmeglobal.com/products/pharmaceuticals/brand/']").each((_, element) => {
    const href = $(element).attr("value")?.trim();
    if (href) urls.add(href);
  });

  return [...urls].sort();
}

export async function discoverEskayefProductUrls() {
  const html = await fetchHtml(SKF_PRODUCTS_URL);
  const $ = cheerio.load(html);
  const urls = new Set<string>();

  $("a[href*='https://www.skfbd.com/product/'], a[href^='/product/']").each((_, element) => {
    const href = $(element).attr("href");
    const absolute = toAbsoluteUrl(href, SKF_PRODUCTS_URL);
    if (!absolute || !absolute.includes("/product/")) return;
    urls.add(absolute);
  });

  return [...urls].sort();
}

export async function discoverDrugInternationalProductUrls() {
  const urls = new Set<string>();

  for (const char of DRUG_TRADE_CHARS) {
    const records = await fetchJson<DrugTradeRecord[]>(`${DRUG_ADMIN_BASE}/api/GetProductByTrade/${char}`);

    for (const record of records) {
      const medicineId = cleanText(record.MEDICINE_ID);
      if (!medicineId) continue;
      urls.add(`${DRUG_PUBLIC_BASE}/${medicineId}`);
    }

    await wait(DISCOVERY_DELAY_MS);
  }

  return [...urls].sort();
}

export async function discoverRenataProductUrls() {
  const catalog = await getRenataCatalog();

  return catalog
    .map((item) => cleanText(item.name))
    .filter((value): value is string => Boolean(value))
    .map((name) => getRenataProductSourceUrl(name))
    .sort();
}

export async function discoverBeximcoProductUrls() {
  const catalog = await getBeximcoCatalog();

  return catalog
    .map((item) => cleanText(item.productAlias))
    .filter((value): value is string => Boolean(value))
    .map((alias) => `${BEXIMCO_PRODUCT_BASE_URL}${encodeURIComponent(alias)}`)
    .sort();
}

export async function discoverAciProductUrls() {
  const html = await fetchHtmlWithBrowserHeaders(ACI_PRODUCTS_URL);
  const $ = cheerio.load(html);
  const urls = new Set<string>();

  $("a[href^='products/'], a[href*='/products/']").each((_, element) => {
    const href = $(element).attr("href");
    const absolute = toAbsoluteUrl(href, ACI_PRODUCTS_URL);
    if (!absolute) return;

    const slug = getSourceExternalId(absolute).toLowerCase();
    if (!slug || slug.startsWith("1-") || slug === "demo-1" || slug === "demo-2" || slug.endsWith("-cover")) return;
    urls.add(absolute);
  });

  return [...urls].sort();
}

export async function fetchSquareProduct(url: string): Promise<StructuredMedicineRecord> {
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);
  const sections = extractSquareSections($);

  const brandNode = $("#toptizerpdetails h1.pdetails").first().clone();
  brandNode.find("sup").remove();

  const headingSpans = $("#toptizerpdetails span");
  const genericName = cleanText(headingSpans.first().text());
  const therapeuticClass = cleanText(headingSpans.eq(1).text());
  const imageUrls = uniqueValues(
    $("#productdetails img[src]")
      .map((_, element) => toAbsoluteUrl($(element).attr("src"), url))
      .get(),
  );
  const packagingText = [sections.Preparation, sections["Dosage & Administration"]].filter(Boolean).join(" ");
  const indications = mapSectionValue(sections, ["Indication", "Indications"]);
  const description = buildCatalogDescription({
    brandName: cleanText(brandNode.text()),
    genericName,
    therapeuticClass,
    indications,
    dosageForm: extractDosageForm(packagingText),
    strength: extractStrength(packagingText),
    companyName: "Square Pharmaceuticals PLC",
  });

  return {
    source: "SQUARE",
    sourceUrl: url,
    sourceExternalId: getSourceExternalId(url),
    brandName: cleanText(brandNode.text()),
    genericName,
    strength: extractStrength(packagingText),
    dosageForm: extractDosageForm(packagingText),
    companyName: "Square Pharmaceuticals PLC",
    description,
    indications,
    packAndPrice: sections.Preparation,
    imageUrl: imageUrls[0],
    imageUrls,
    dosageAdministration: sections["Dosage & Administration"],
    therapeuticClass,
    raw: {
      sections,
      imageUrls,
    },
  };
}

export async function fetchInceptaProduct(url: string): Promise<StructuredMedicineRecord> {
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);
  const sections = extractInceptaSections($);
  const titleNode = $(".mtcontnts h2").first().clone();
  const genericNode = titleNode.find("span").first();
  const genericName = stripOuterParentheses(genericNode.text());
  genericNode.remove();

  const presentationText = [sections.Presentation, sections["Commercial Pack"]].filter(Boolean).join(" ");
  const imageUrls = uniqueValues(
    $("#bxsliderprd img[src]")
      .map((_, element) => toAbsoluteUrl($(element).attr("src"), url))
      .get(),
  );
  const therapeuticClass = cleanText($("h3.tclshead").first().text())?.replace(/^Therapeutic Group:\s*/i, "");
  const parsedDescription = sections.Description;
  const description = buildCatalogDescription({
    brandName: cleanText(titleNode.text()),
    genericName,
    companyName: "Incepta Pharmaceuticals Ltd.",
    therapeuticClass,
    indications: sections.Indications,
    description: parsedDescription,
    dosageForm: extractDosageForm(presentationText),
    strength: extractStrength(presentationText),
  });

  return {
    source: "INCEPTA",
    sourceUrl: url,
    sourceExternalId: getSourceExternalId(url),
    brandName: cleanText(titleNode.text()),
    genericName,
    strength: extractStrength(presentationText),
    dosageForm: extractDosageForm(presentationText),
    companyName: "Incepta Pharmaceuticals Ltd.",
    description,
    indications: sections.Indications,
    packAndPrice: sections["Commercial Pack"] ?? sections.Presentation,
    imageUrl: imageUrls[0],
    imageUrls,
    dosageAdministration: sections["Dosage & Administration"],
    sideEffects: sections["Side Effects"],
    pregnancyLactation: sections["Use in Pregnancy & Lactation"],
    precautionsWarnings: sections.Precautions,
    therapeuticClass,
    storageConditions: sections.Storage,
    raw: {
      sections,
      imageUrls,
    },
  };
}

export async function fetchAcmeProduct(url: string): Promise<StructuredMedicineRecord> {
  const html = await fetchHtml(url);
  if (/warning:\s+undefined variable|trying to access array offset/i.test(html)) {
    throw new Error(`ACME source returned a malformed product page: ${url}`);
  }
  const $ = cheerio.load(html);
  const sections = extractAcmeSections($);
  const brandName = cleanText($(".pageBanrTitle .pdtlh").first().text());
  const genericName = cleanText($(".pageBanrTitle .onprdDetls").first().text());
  const therapeuticClass = cleanText($(".pageBanrTitle h3").first().text());

  if (!brandName || /^warning:/i.test(brandName)) {
    throw new Error(`ACME source did not return a valid brand name: ${url}`);
  }
  const pdfUrl = toAbsoluteUrl($(".tradeDetailsBtn a[href$='.pdf']").first().attr("href"), url);
  const imageUrls = uniqueValues(
    $(".slide_group img[src]")
      .map((_, element) => toAbsoluteUrl($(element).attr("src"), url))
      .get(),
  );
  const composition = mapSectionValue(sections, ["Composition", "Presentation"]);
  const indications = mapSectionValue(sections, ["Indication", "Indications"]);
  const dosageAdministration = mapSectionValue(sections, ["Dosage and Administration", "Dosage & Administration"]);
  const packAndPrice = mapSectionValue(sections, ["Packing", "Pack", "Pack Size"]);
  const strength = extractStrength([composition, indications, dosageAdministration].filter(Boolean).join(" "));
  const dosageForm = extractDosageForm([composition, packAndPrice, pdfUrl].filter(Boolean).join(" "));
  const description = buildCatalogDescription({
    brandName,
    genericName,
    strength,
    dosageForm,
    therapeuticClass,
    companyName: "The ACME Laboratories Ltd.",
    indications,
  });

  return {
    source: "ACME",
    sourceUrl: url,
    sourceExternalId: getSourceExternalId(url),
    brandName,
    genericName,
    strength,
    dosageForm,
    companyName: "The ACME Laboratories Ltd.",
    description,
    indications,
    packAndPrice,
    imageUrl: imageUrls[0],
    imageUrls,
    dosageAdministration,
    therapeuticClass,
    raw: {
      sections,
      composition,
      pdfUrl,
      imageUrls,
    },
  };
}

export async function fetchEskayefProduct(url: string): Promise<StructuredMedicineRecord> {
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);
  const brandName = cleanText($(".product_slider_content h5").first().text());
  const infoPairs: Record<string, string> = {};

  $(".product_slider_content .prodcut_slider_inner_content > p").each((_, element) => {
    const label = cleanText($(element).text());
    const value = cleanText($(element).next("h6").first().text());
    if (label && value) {
      infoPairs[label] = value;
    }
  });

  const genericName = mapSectionValue(infoPairs, ["Generic Name"]);
  const therapeuticClass = mapSectionValue(infoPairs, ["Therapeutic Class"]);
  const pdfUrl = toAbsoluteUrl($(".product_share_button a[href*='/uploads/medicinePDF/']").first().attr("href"), url);
  const imageUrls = uniqueValues(
    $(".product_slider_img img[src]")
      .map((_, element) => toAbsoluteUrl($(element).attr("src"), url))
      .get(),
  );
  const dosageForm = extractDosageForm([brandName, genericName, pdfUrl].filter(Boolean).join(" "));
  const description = buildCatalogDescription({
    brandName,
    genericName,
    dosageForm,
    therapeuticClass,
    companyName: "Eskayef Pharmaceuticals Ltd.",
  });

  return {
    source: "ESKAYEF",
    sourceUrl: url,
    sourceExternalId: getSourceExternalId(url),
    brandName,
    genericName,
    dosageForm,
    companyName: "Eskayef Pharmaceuticals Ltd.",
    description,
    therapeuticClass,
    imageUrl: imageUrls[0],
    imageUrls,
    raw: {
      infoPairs,
      pdfUrl,
      imageUrls,
    },
  };
}

export async function fetchDrugInternationalProduct(url: string): Promise<StructuredMedicineRecord> {
  const sourceExternalId = getSourceExternalId(url);
  const medicineId = cleanText(sourceExternalId)?.replace(/[^0-9]/g, "");

  if (!medicineId) {
    throw new Error(`Unable to resolve Drug International medicine id from URL: ${url}`);
  }

  const [detailResponse, therapeuticGroupMap] = await Promise.all([
    fetchJson<DrugDetailRecord[]>(`${DRUG_ADMIN_BASE}/api/GetSingleProduct/${medicineId}`),
    getDrugTherapeuticGroupMap(),
  ]);
  const detail = detailResponse[0];

  if (!detail?.MEDICINE_ID || !detail.MEDICINE_NAME) {
    throw new Error(`Drug International detail payload missing medicine record for id ${medicineId}`);
  }

  const richBlocks = extractTextBlocksFromHtmlFragment(detail.MEDICINE_DESC);
  const labeledSections = parseLabeledTextBlocks(richBlocks);
  const therapeuticClass = detail.TH_GRP_ID ? therapeuticGroupMap.get(detail.TH_GRP_ID) : undefined;
  const strength = parseStrengthWithUnit(detail.STRENGTH, detail.UOM_NAME) ?? extractStrength(labeledSections.composition);
  const packAndPrice = labeledSections.packAndPrice;
  const imageUrls = uniqueValues((detail.MEDICINE_IMAGES ?? []).map((item) => toDrugAdminAssetUrl(item)));
  const dosageForm = extractDosageForm([
    labeledSections.composition,
    labeledSections.packAndPrice,
    detail.MEDICINE_NAME,
  ].filter(Boolean).join(" "));
  const description = buildCatalogDescription({
    brandName: detail.MEDICINE_NAME,
    strength,
    dosageForm,
    genericName: labeledSections.composition,
    therapeuticClass,
    companyName: "Drug International Ltd.",
    indications: labeledSections.indications,
    description: labeledSections.description,
  });
  const pdfUrl = toDrugAdminAssetUrl(detail.INSERT_FILE);

  return {
    source: "DRUG_INTL",
    sourceUrl: url,
    sourceExternalId: medicineId,
    brandName: cleanText(detail.MEDICINE_NAME),
    genericName: cleanText(labeledSections.composition),
    strength,
    dosageForm,
    companyName: "Drug International Ltd.",
    description,
    indications: labeledSections.indications,
    packAndPrice,
    imageUrl: imageUrls[0],
    imageUrls,
    pharmacology: labeledSections.pharmacology,
    dosageAdministration: labeledSections.dosageAdministration,
    sideEffects: labeledSections.sideEffects,
    contraindications: labeledSections.contraindications,
    interactions: labeledSections.interactions,
    pregnancyLactation: labeledSections.pregnancyLactation,
    precautionsWarnings: labeledSections.precautionsWarnings,
    therapeuticClass,
    storageConditions: labeledSections.storageConditions,
    raw: {
      detail,
      labeledSections,
      pdfUrl,
      imageUrls,
    },
  };
}

function extractBeximcoImageUrls(record: BeximcoCatalogRecord) {
  return uniqueValues(
    [
      record.productUrl,
      record.productTwoUrl,
      record.productThreeUrl,
      record.productFourUrl,
      record.productFiveUrl,
      record.thumbUrl,
    ].map((value) => toAbsoluteUrl(value, BEXIMCO_SITE_URL)),
  );
}

function parseBeximcoSections(record: BeximcoCatalogRecord) {
  const textBlocks = extractTextBlocksFromHtmlFragment(record.description ?? record.shortDesc);
  const sections = parseLabeledTextBlocks(textBlocks);

  const description = normalizeMultilineText(
    [sections.description, extractTextFromHtmlFragment(record.shortDesc), record.brandDesc].filter(Boolean).join("\n\n"),
  );

  return {
    sections,
    description,
    packAndPrice: mapSectionValue(sections, ["packAndPrice", "composition"]) ?? cleanText(record.packSize),
  };
}

export async function fetchRenataProduct(url: string): Promise<StructuredMedicineRecord> {
  const externalId = getSourceExternalId(url).replace(/^brand=/, "");
  const catalog = await getRenataCatalog();
  const product =
    catalog.find((item) => getRenataProductSourceUrl(item.name ?? "") === url) ??
    catalog.find((item) => slugify(item.name ?? "", { lower: true, strict: true }) === externalId);

  if (!product?.name) {
    throw new Error(`Renata product not found for ${url}`);
  }

  const { indications, therapeuticClass } = parseRenataTherapeuticSegment(product.therapeuticSegment);
  const imageUrls = uniqueValues((product.image ?? []).map((item) => toAbsoluteUrl(item, RENATA_PRODUCTS_URL)));
  const description = buildCatalogDescription({
    brandName: cleanText(product.name),
    genericName: cleanText(product.genereicName),
    strength: cleanText(product.strengths),
    dosageForm: cleanText(product.dosageForm),
    therapeuticClass,
    companyName: RENATA_COMPANY_NAME,
    indications,
    description: cleanText(product.therapeuticSegment),
  });

  return {
    source: "RENATA",
    sourceUrl: url,
    sourceExternalId: slugify(product.name, { lower: true, strict: true }),
    brandName: cleanText(product.name),
    genericName: cleanText(product.genereicName),
    strength: cleanText(product.strengths),
    dosageForm: cleanText(product.dosageForm),
    companyName: RENATA_COMPANY_NAME,
    description,
    indications,
    packAndPrice: cleanText(product.packSize),
    imageUrl: imageUrls[0],
    imageUrls,
    therapeuticClass,
    raw: {
      product,
      sourcePageUrl: RENATA_PRODUCTS_URL,
      imageUrls,
    },
  };
}

export async function fetchBeximcoProduct(url: string): Promise<StructuredMedicineRecord> {
  const alias = getSourceExternalId(url);
  const catalog = await getBeximcoCatalog();
  const product = catalog.find((item) => cleanText(item.productAlias)?.toLowerCase() === alias.toLowerCase());

  if (!product?.productName) {
    throw new Error(`Beximco product not found for ${url}`);
  }

  const imageUrls = extractBeximcoImageUrls(product);
  const { sections, description, packAndPrice } = parseBeximcoSections(product);
  const strength = cleanText(product.productDose) ?? extractStrength([sections.composition, packAndPrice].filter(Boolean).join(" "));
  const dosageForm = extractDosageForm([product.productName, packAndPrice, sections.composition].filter(Boolean).join(" "));
  const indications = sections.indications ?? cleanText(product.shortDesc);

  return {
    source: "BEXIMCO",
    sourceUrl: url,
    sourceExternalId: cleanText(product.productAlias),
    brandName: cleanText(product.productName),
    genericName: cleanText(product.genericName),
    strength,
    dosageForm,
    companyName: BEXIMCO_COMPANY_NAME,
    description: buildCatalogDescription({
      brandName: cleanText(product.productName),
      genericName: cleanText(product.genericName),
      strength,
      dosageForm,
      therapeuticClass: cleanText(product.therapeuticClass),
      companyName: BEXIMCO_COMPANY_NAME,
      indications,
      description,
    }),
    indications,
    packAndPrice,
    imageUrl: imageUrls[0],
    imageUrls,
    pharmacology: sections.pharmacology,
    dosageAdministration: sections.dosageAdministration,
    sideEffects: sections.sideEffects,
    contraindications: sections.contraindications,
    interactions: sections.interactions,
    pregnancyLactation: sections.pregnancyLactation,
    precautionsWarnings: sections.precautionsWarnings,
    therapeuticClass: cleanText(product.therapeuticClass) ?? sections.therapeuticClass,
    storageConditions: sections.storageConditions,
    raw: {
      product,
      sections,
      imageUrls,
    },
  };
}

export async function fetchAciProduct(url: string): Promise<StructuredMedicineRecord> {
  const html = await fetchHtmlWithBrowserHeaders(url);
  const $ = cheerio.load(html);
  const titleNode = $(".product-titel h1.display-4").first().clone();
  titleNode.find("sup").remove();

  const brandName = cleanText(titleNode.text());
  const genericName = cleanText($(".product-titel h5").first().text());
  const sections = extractAciSections($);
  const packAndPrice = normalizeMultilineText([sections.presentation, sections.packageQuantities].filter(Boolean).join("\n\n"));
  const storageConditions = normalizeMultilineText(
    [sections.storageConditions, sections.packageQuantities?.match(/Storage[\s\S]*/i)?.[0]].filter(Boolean).join("\n\n"),
  );
  const strength = extractStrength([sections.presentation, packAndPrice, brandName].filter(Boolean).join(" "));
  const dosageForm = extractDosageForm([sections.presentation, packAndPrice, brandName].filter(Boolean).join(" "));
  const imageUrls = uniqueValues(
    $("img[src*='assets/images/']")
      .map((_, element) => toAbsoluteUrl($(element).attr("src"), url))
      .get()
      .filter((imageUrl) => Boolean(imageUrl && /\.(?:png|jpe?g|webp)$/i.test(imageUrl)))
      .filter((imageUrl) => !/\/logo\/|slogan|partner-bottom-shade|awards/i.test(imageUrl))
      .filter((imageUrl) => !/\.svg(?:$|\?)/i.test(imageUrl))
  );

  return {
    source: "ACI",
    sourceUrl: url,
    sourceExternalId: getSourceExternalId(url),
    brandName,
    genericName,
    strength,
    dosageForm,
    companyName: ACI_COMPANY_NAME,
    description: buildCatalogDescription({
      brandName,
      genericName,
      strength,
      dosageForm,
      companyName: ACI_COMPANY_NAME,
      indications: sections.indications,
      description: sections.overview,
      storageConditions,
    }),
    indications: sections.indications,
    packAndPrice,
    imageUrl: imageUrls[0],
    imageUrls,
    pharmacology: sections.overview,
    dosageAdministration: sections.dosageAdministration,
    sideEffects: sections.sideEffects,
    contraindications: sections.contraindications,
    interactions: sections.interactions,
    pregnancyLactation: sections.pregnancyLactation,
    precautionsWarnings: sections.precautionsWarnings,
    storageConditions,
    raw: {
      sections,
      imageUrls,
    },
  };
}

export const bangladeshManufacturerDiscoverers: Record<BangladeshManufacturerSource, () => Promise<string[]>> = {
  SQUARE: discoverSquareProductUrls,
  INCEPTA: discoverInceptaProductUrls,
  ACME: discoverAcmeProductUrls,
  ESKAYEF: discoverEskayefProductUrls,
  DRUG_INTL: discoverDrugInternationalProductUrls,
  RENATA: discoverRenataProductUrls,
  BEXIMCO: discoverBeximcoProductUrls,
  ACI: discoverAciProductUrls,
};

export const bangladeshManufacturerAdapters: Record<BangladeshManufacturerSource, ImportAdapter> = {
  SQUARE: {
    sourceName: "SQUARE",
    fetchAndParse: fetchSquareProduct,
  },
  INCEPTA: {
    sourceName: "INCEPTA",
    fetchAndParse: fetchInceptaProduct,
  },
  ACME: {
    sourceName: "ACME",
    fetchAndParse: fetchAcmeProduct,
  },
  ESKAYEF: {
    sourceName: "ESKAYEF",
    fetchAndParse: fetchEskayefProduct,
  },
  DRUG_INTL: {
    sourceName: "DRUG_INTL",
    fetchAndParse: fetchDrugInternationalProduct,
  },
  RENATA: {
    sourceName: "RENATA",
    fetchAndParse: fetchRenataProduct,
  },
  BEXIMCO: {
    sourceName: "BEXIMCO",
    fetchAndParse: fetchBeximcoProduct,
  },
  ACI: {
    sourceName: "ACI",
    fetchAndParse: fetchAciProduct,
  },
};
