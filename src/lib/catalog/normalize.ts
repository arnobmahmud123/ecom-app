import slugify from "slugify";

export const trackedMedicineFields = [
  "brandName",
  "genericName",
  "manufacturerName",
  "strength",
  "dosageForm",
  "packSize",
  "description",
  "indications",
  "pharmacology",
  "dosageAdministration",
  "contraindications",
  "interactions",
  "pregnancyLactation",
  "precautionsWarnings",
  "therapeuticClass",
  "storageConditions",
  "prescriptionRequired",
  "imageUrls",
] as const;

const maxSearchDocumentLength = 1800;

export type TrackedMedicineField = (typeof trackedMedicineFields)[number];

const dosageFormAliases: Record<string, string> = {
  tablet: "tablet",
  tab: "tablet",
  capsule: "capsule",
  cap: "capsule",
  syrup: "syrup",
  suspension: "suspension",
  injection: "injection",
  inj: "injection",
  cream: "cream",
  ointment: "ointment",
  gel: "gel",
  drops: "drops",
  drop: "drops",
  inhaler: "inhaler",
  solution: "solution",
  lotion: "lotion",
  powder: "powder",
  suppository: "suppository",
  spray: "spray",
};

export type MedicineIdentityInput = {
  brandName?: string | null;
  genericName?: string | null;
  strength?: string | null;
  dosageForm?: string | null;
  manufacturerName?: string | null;
};

export function normalizeCatalogText(value?: string | null) {
  return (value ?? "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9.%/+()\-\s]/g, " ")
    .replace(/(?<!\d)\.(?!\d)/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeStrength(value?: string | null) {
  return normalizeCatalogText(value)
    .replace(/\bmilligram(s)?\b/g, "mg")
    .replace(/\bmicrogram(s)?\b/g, "mcg")
    .replace(/\bgram(s)?\b/g, "g")
    .replace(/\bmilliliter(s)?\b/g, "ml")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeDosageForm(value?: string | null) {
  const normalized = normalizeCatalogText(value);
  if (!normalized) return "";

  const firstWord = normalized.split(" ")[0] ?? normalized;
  return dosageFormAliases[firstWord] ?? normalized;
}

export function buildMedicineCanonicalName(input: MedicineIdentityInput) {
  return [input.brandName, input.strength].filter(Boolean).join(" ").trim() || input.genericName?.trim() || "Unnamed medicine";
}

export function buildMedicineDuplicateKey(input: MedicineIdentityInput) {
  return [
    normalizeCatalogText(input.brandName) || "na",
    normalizeCatalogText(input.genericName) || "na",
    normalizeStrength(input.strength) || "na",
    normalizeDosageForm(input.dosageForm) || "na",
    normalizeCatalogText(input.manufacturerName) || "na",
  ].join("::");
}

export function buildMedicineSlug(input: MedicineIdentityInput) {
  const canonical = buildMedicineCanonicalName(input);
  const manufacturer = input.manufacturerName?.trim();

  return slugify([canonical, manufacturer].filter(Boolean).join(" "), {
    lower: true,
    strict: true,
    trim: true,
  });
}

export function buildMedicineSearchDocument(parts: Array<string | null | undefined | boolean>) {
  const value = parts
    .map((part) => (typeof part === "boolean" ? (part ? "prescription required rx" : "otc over the counter") : part ?? ""))
    .map((part) => normalizeCatalogText(part))
    .filter(Boolean)
    .join(" ");

  if (value.length <= maxSearchDocumentLength) {
    return value;
  }

  return value.slice(0, maxSearchDocumentLength).trim();
}

export function makeNormalizedIdentity(input: MedicineIdentityInput) {
  return {
    duplicateKey: buildMedicineDuplicateKey(input),
    normalizedBrandName: normalizeCatalogText(input.brandName),
    normalizedGenericName: normalizeCatalogText(input.genericName),
    normalizedStrength: normalizeStrength(input.strength),
    normalizedDosageForm: normalizeDosageForm(input.dosageForm),
    normalizedManufacturerName: normalizeCatalogText(input.manufacturerName),
  };
}
