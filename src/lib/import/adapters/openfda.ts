import type { ImportAdapter, StructuredMedicineRecord } from "@/lib/import/adapter";

export type OpenFdaLabelRecord = {
  set_id?: string;
  id?: string;
  active_ingredient?: string[];
  adverse_reactions?: string[];
  contraindications?: string[];
  description?: string[];
  dosage_and_administration?: string[];
  drug_interactions?: string[];
  indications_and_usage?: string[];
  pharmacodynamics?: string[];
  pharmacokinetics?: string[];
  purpose?: string[];
  spl_product_data_elements?: string[];
  storage_and_handling?: string[];
  use_in_specific_populations?: string[];
  warnings?: string[];
  warnings_and_cautions?: string[];
  warnings_and_precautions?: string[];
  openfda?: {
    brand_name?: string[];
    generic_name?: string[];
    manufacturer_name?: string[];
    dosage_form?: string[];
    route?: string[];
    product_type?: string[];
    pharm_class_epc?: string[];
    pharm_class_cs?: string[];
    rxcui?: string[];
    spl_set_id?: string[];
  };
};

const OPENFDA_BASE = "https://api.fda.gov/drug/label.json";

function firstText(values?: string[]) {
  return values?.map((value) => value.replace(/\s+/g, " ").trim()).find(Boolean);
}

function toTitleCase(value?: string | null) {
  if (!value) return undefined;
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function buildDailyMedUrl(record: OpenFdaLabelRecord) {
  const setId = record.openfda?.spl_set_id?.[0] ?? record.set_id;
  if (!setId) return undefined;
  return `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setId}`;
}

export function buildOpenFdaSourceUrl(sourceKey: string) {
  return `${OPENFDA_BASE}?search=${encodeURIComponent(`set_id:"${sourceKey}"`)}&limit=1`;
}

function parseStrength(record: OpenFdaLabelRecord) {
  const activeIngredient = firstText(record.active_ingredient);
  if (activeIngredient) {
    const match = activeIngredient.match(/(\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|%))/i);
    if (match?.[1]) return match[1];
  }

  const productData = firstText(record.spl_product_data_elements);
  if (!productData) return undefined;

  const match = productData.match(/(\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|%))/i);
  return match?.[1];
}

export function getOpenFdaRecordKey(record: OpenFdaLabelRecord) {
  return record.openfda?.spl_set_id?.[0] ?? record.set_id ?? record.id ?? firstText(record.spl_product_data_elements);
}

export function mapOpenFdaRecord(record: OpenFdaLabelRecord): StructuredMedicineRecord | null {
  const brandName = toTitleCase(firstText(record.openfda?.brand_name)) ?? toTitleCase(firstText(record.openfda?.generic_name));
  const genericName = toTitleCase(firstText(record.openfda?.generic_name));
  const companyName = toTitleCase(firstText(record.openfda?.manufacturer_name));

  if (!brandName || !genericName || !companyName) {
    return null;
  }

  const dosageForm = toTitleCase(firstText(record.openfda?.dosage_form)) ?? toTitleCase(firstText(record.openfda?.route));
  const therapeuticClass = toTitleCase(firstText(record.openfda?.pharm_class_epc)) ?? toTitleCase(firstText(record.openfda?.pharm_class_cs));
  const description = firstText(record.description) ?? firstText(record.purpose) ?? firstText(record.spl_product_data_elements);

  const sourceKey = getOpenFdaRecordKey(record);
  const sourceUrl =
    (sourceKey ? buildOpenFdaSourceUrl(sourceKey) : undefined) ??
    buildDailyMedUrl(record) ??
    `${OPENFDA_BASE}?search=${encodeURIComponent(`openfda.brand_name:"${brandName}"`)}&limit=1`;

  return {
    source: "OPENFDA",
    sourceUrl,
    sourceExternalId: sourceKey ?? undefined,
    brandName,
    genericName,
    strength: parseStrength(record),
    dosageForm,
    companyName,
    description,
    indications: firstText(record.indications_and_usage),
    pharmacology: [firstText(record.pharmacodynamics), firstText(record.pharmacokinetics)].filter(Boolean).join("\n\n") || undefined,
    dosageAdministration: firstText(record.dosage_and_administration),
    sideEffects: firstText(record.adverse_reactions),
    contraindications: firstText(record.contraindications),
    interactions: firstText(record.drug_interactions),
    pregnancyLactation: firstText(record.use_in_specific_populations),
    precautionsWarnings:
      firstText(record.warnings_and_precautions) ??
      firstText(record.warnings_and_cautions) ??
      firstText(record.warnings),
    therapeuticClass,
    storageConditions: firstText(record.storage_and_handling),
    raw: record as Record<string, unknown>,
  };
}

async function fetchOpenFdaRecordBySourceUrl(url: string) {
  let requestUrl = url;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("dailymed.nlm.nih.gov")) {
      const setId = parsed.searchParams.get("setid");
      if (setId) {
        requestUrl = buildOpenFdaSourceUrl(setId);
      }
    } else if (!parsed.hostname.includes("api.fda.gov")) {
      const sourceKey = parsed.searchParams.get("set_id") ?? parsed.searchParams.get("setid");
      if (sourceKey) {
        requestUrl = buildOpenFdaSourceUrl(sourceKey);
      }
    }
  } catch {
    requestUrl = url;
  }

  const response = await fetch(requestUrl, {
    headers: {
      "User-Agent": "ShasthoCareBD-Import/1.0 (+reference medicine sync)",
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`openFDA record request failed (${response.status})`);
  }

  const payload = (await response.json()) as {
    results?: OpenFdaLabelRecord[];
  };

  const record = payload.results?.[0];
  if (!record) {
    throw new Error(`openFDA did not return a label record for ${url}`);
  }

  return record;
}

export const openFdaAdapter: ImportAdapter = {
  sourceName: "OPENFDA",
  async fetchAndParse(url: string) {
    const record = await fetchOpenFdaRecordBySourceUrl(url);
    const mapped = mapOpenFdaRecord(record);

    if (!mapped) {
      throw new Error(`openFDA label payload could not be normalized for ${url}`);
    }

    return {
      ...mapped,
      sourceUrl: url,
      raw: {
        ...mapped.raw,
        openfdaRecord: record,
      },
    };
  },
};

export async function fetchOpenFdaLabelPage({
  limit = 100,
  skip = 0,
  search,
}: {
  limit?: number;
  skip?: number;
  search?: string;
}) {
  const params = new URLSearchParams({
    limit: String(Math.max(1, Math.min(limit, 100))),
    skip: String(Math.max(0, skip)),
  });

  if (search) {
    params.set("search", search);
  }

  const response = await fetch(`${OPENFDA_BASE}?${params.toString()}`, {
    headers: {
      "User-Agent": "ShasthoCareBD-Import/1.0 (+reference medicine sync)",
    },
  });

  if (!response.ok) {
    throw new Error(`openFDA request failed (${response.status})`);
  }

  const payload = (await response.json()) as {
    meta?: {
      results?: {
        total?: number;
        skip?: number;
        limit?: number;
      };
    };
    results?: OpenFdaLabelRecord[];
  };

  return {
    total: payload.meta?.results?.total ?? 0,
    skip: payload.meta?.results?.skip ?? skip,
    limit: payload.meta?.results?.limit ?? limit,
    results: payload.results ?? [],
  };
}
