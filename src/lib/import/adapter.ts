export type StructuredMedicineRecord = {
  source:
    | "MEDEX"
    | "AROGGA"
    | "OPENFDA"
    | "DAILYMED"
    | "SQUARE"
    | "INCEPTA"
    | "ACME"
    | "ESKAYEF"
    | "DRUG_INTL"
    | "RENATA"
    | "BEXIMCO"
    | "ACI";
  sourceUrl: string;
  sourceExternalId?: string;
  brandName?: string;
  genericName?: string;
  strength?: string;
  dosageForm?: string;
  companyName?: string;
  description?: string;
  indications?: string;
  packAndPrice?: string;
  imageUrl?: string;
  pharmacology?: string;
  dosageAdministration?: string;
  sideEffects?: string;
  contraindications?: string;
  interactions?: string;
  pregnancyLactation?: string;
  precautionsWarnings?: string;
  therapeuticClass?: string;
  storageConditions?: string;
  imageUrls?: string[];
  raw: Record<string, unknown>;
};

export type ImportAdapter = {
  sourceName:
    | "MEDEX"
    | "AROGGA"
    | "OPENFDA"
    | "DAILYMED"
    | "SQUARE"
    | "INCEPTA"
    | "ACME"
    | "ESKAYEF"
    | "DRUG_INTL"
    | "RENATA"
    | "BEXIMCO"
    | "ACI";
  fetchAndParse(url: string): Promise<StructuredMedicineRecord>;
};
