export const allBangladeshSources = [
  "SQUARE",
  "INCEPTA",
  "ACME",
  "ESKAYEF",
  "DRUG_INTL",
  "RENATA",
  "BEXIMCO",
  "ACI",
] as const;

export const legacyBangladeshCatalogSources = ["MEDEX", ...allBangladeshSources] as const;
export const bangladeshCatalogSources = ["MEDEX", "AROGGA", ...allBangladeshSources] as const;

export const focusedBangladeshSources = ["RENATA", "BEXIMCO", "ACI"] as const;

export type BangladeshImportSource = (typeof allBangladeshSources)[number];
export type BangladeshCatalogSource = (typeof bangladeshCatalogSources)[number];
export type LegacyBangladeshCatalogSource = (typeof legacyBangladeshCatalogSources)[number];

export const bangladeshSourceLabels: Record<BangladeshImportSource, string> = {
  SQUARE: "Square",
  INCEPTA: "Incepta",
  ACME: "ACME",
  ESKAYEF: "Eskayef",
  DRUG_INTL: "Drug International",
  RENATA: "Renata",
  BEXIMCO: "Beximco",
  ACI: "ACI",
};

export type BangladeshSourceRegistryKey =
  | BangladeshCatalogSource
  | "EPHARMA"
  | "MEDEASY"
  | "OSUDPOTRO";

export type BangladeshSourceRegistryKind =
  | "OFFICIAL_MANUFACTURER"
  | "DIRECTORY"
  | "EPHARMACY";

export type BangladeshSourceCoverageStatus =
  | "LIVE_IMPORT"
  | "COOKIE_GATED_IMPORT"
  | "DISCOVERY_ONLY"
  | "PLANNED";

export type BangladeshSourceRegistryEntry = {
  key: BangladeshSourceRegistryKey;
  label: string;
  kind: BangladeshSourceRegistryKind;
  coverageStatus: BangladeshSourceCoverageStatus;
  websiteUrl: string;
  catalogUrl?: string;
  importSource?: BangladeshCatalogSource;
  note: string;
};

export const bangladeshSourceRegistry: BangladeshSourceRegistryEntry[] = [
  {
    key: "MEDEX",
    label: "MedEx Bangladesh",
    kind: "DIRECTORY",
    coverageStatus: "COOKIE_GATED_IMPORT",
    websiteUrl: "https://medex.com.bd",
    catalogUrl: "https://medex.com.bd/brands",
    importSource: "MEDEX",
    note: "Structured Bangladesh medicine directory. Import remains rate-limited and requires a verified session cookie because MedEx may present CAPTCHA challenges.",
  },
  {
    key: "AROGGA",
    label: "Arogga",
    kind: "EPHARMACY",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.arogga.com",
    importSource: "AROGGA",
    note: "Verified Bangladesh e-pharmacy source with phased raw/staging import support. Duplicate records are auto-flagged before review and publication.",
  },
  {
    key: "EPHARMA",
    label: "ePharma",
    kind: "EPHARMACY",
    coverageStatus: "DISCOVERY_ONLY",
    websiteUrl: "https://epharma.com.bd",
    note: "Verified Bangladesh online pharmacy. Treat as a marketplace source, not an official manufacturer feed.",
  },
  {
    key: "MEDEASY",
    label: "MedEasy",
    kind: "EPHARMACY",
    coverageStatus: "DISCOVERY_ONLY",
    websiteUrl: "https://medeasy.health",
    note: "Verified Bangladesh e-pharmacy source. Use only as a review-first source until a dedicated adapter exists.",
  },
  {
    key: "OSUDPOTRO",
    label: "Osudpotro",
    kind: "EPHARMACY",
    coverageStatus: "DISCOVERY_ONLY",
    websiteUrl: "https://osudpotro.com",
    note: "Verified Bangladesh pharmacy marketplace source. Requires separate image/content review before publication.",
  },
  {
    key: "SQUARE",
    label: "Square Pharmaceuticals",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.squarepharma.com.bd",
    importSource: "SQUARE",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "INCEPTA",
    label: "Incepta Pharmaceuticals",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.inceptapharma.com",
    importSource: "INCEPTA",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "ACME",
    label: "ACME Laboratories",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.acmeglobal.com",
    importSource: "ACME",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "ESKAYEF",
    label: "Eskayef Pharmaceuticals",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.skfbd.com",
    importSource: "ESKAYEF",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "DRUG_INTL",
    label: "Drug International",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.drug-international.com",
    importSource: "DRUG_INTL",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "RENATA",
    label: "Renata",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.renata-ltd.com",
    importSource: "RENATA",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "BEXIMCO",
    label: "Beximco Pharma",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.beximcopharma.com",
    importSource: "BEXIMCO",
    note: "Official manufacturer catalog with live phased import support.",
  },
  {
    key: "ACI",
    label: "ACI Limited",
    kind: "OFFICIAL_MANUFACTURER",
    coverageStatus: "LIVE_IMPORT",
    websiteUrl: "https://www.aci-bd.com",
    importSource: "ACI",
    note: "Official manufacturer catalog with live phased import support.",
  },
];

export const bangladeshSourceRegistryMap = Object.fromEntries(
  bangladeshSourceRegistry.map((entry) => [entry.key, entry]),
) as Record<BangladeshSourceRegistryKey, BangladeshSourceRegistryEntry>;

export const bangladeshSourceKindLabels: Record<BangladeshSourceRegistryKind, string> = {
  OFFICIAL_MANUFACTURER: "Official manufacturer",
  DIRECTORY: "Directory",
  EPHARMACY: "ePharmacy",
};

export const bangladeshCoverageStatusLabels: Record<BangladeshSourceCoverageStatus, string> = {
  LIVE_IMPORT: "Live import",
  COOKIE_GATED_IMPORT: "Cookie gated",
  DISCOVERY_ONLY: "Discovery only",
  PLANNED: "Planned",
};

export function isBangladeshCatalogSource(value?: string | null): value is BangladeshCatalogSource {
  return Boolean(value && bangladeshCatalogSources.includes(value as BangladeshCatalogSource));
}

export function isLegacyBangladeshCatalogSource(value?: string | null): value is LegacyBangladeshCatalogSource {
  return Boolean(value && legacyBangladeshCatalogSources.includes(value as LegacyBangladeshCatalogSource));
}

export function isBangladeshImportSource(value?: string | null): value is BangladeshImportSource {
  return Boolean(value && allBangladeshSources.includes(value as BangladeshImportSource));
}

export function isBangladeshSourceRegistryKey(value?: string | null): value is BangladeshSourceRegistryKey {
  return Boolean(value && bangladeshSourceRegistry.some((entry) => entry.key === value));
}
