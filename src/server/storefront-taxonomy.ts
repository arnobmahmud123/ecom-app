import { normalizeCatalogText } from "@/lib/catalog/normalize";

type CategoryRule = {
  slugs: string[];
  keywords: string[];
};

export type CategoryClassifierInput = {
  name?: string | null;
  genericName?: string | null;
  dosageForm?: string | null;
  description?: string | null;
  indications?: string | null;
  therapeuticClass?: string | null;
  pregnancyLactation?: string | null;
  precautionsWarnings?: string | null;
};

const categoryRules: CategoryRule[] = [
  {
    slugs: ["oncology"],
    keywords: ["oncology", "anti cancer", "anti-cancer", "cancer", "tumor", "carcinoma", "chemotherapy"],
  },
  {
    slugs: ["antibiotic"],
    keywords: ["antibiotic", "anti infective", "anti-infective", "antibacterial", "anti bacterial", "antifungal", "antiviral", "infection", "cephalosporin"],
  },
  {
    slugs: ["cardiovascular"],
    keywords: ["cardiovascular", "cardio", "hypertension", "anti hypertensive", "anti-hypertensive", "angina", "beta blocker", "cholesterol", "lipid", "heart failure"],
  },
  {
    slugs: ["diabetes"],
    keywords: ["diabetes", "diabetic", "glycemic", "glucose", "insulin", "metformin", "glimepiride"],
  },
  {
    slugs: ["eye-ear-nasal"],
    keywords: ["ophthalmic", "eye", "ear", "nasal", "otic", "ophthalmology"],
  },
  {
    slugs: ["dermatology"],
    keywords: ["dermat", "skin", "topical", "cream", "ointment", "gel", "lotion", "acne", "eczema"],
  },
  {
    slugs: ["bone-and-joint"],
    keywords: ["bone", "joint", "arthritis", "osteoporosis", "calcium", "vitamin d", "musculoskeletal"],
  },
  {
    slugs: ["cold-and-cough"],
    keywords: ["cold", "cough", "decongestant", "expectorant", "sore throat", "flu"],
  },
  {
    slugs: ["allergy-and-asthma", "allergy-respiratory", "respiratory-allergy"],
    keywords: ["allergy", "allergic", "asthma", "respiratory", "bronchodilator", "antihistamine", "anti histamine", "inhaler", "wheeze"],
  },
  {
    slugs: ["gastrointestinal", "digestive-care"],
    keywords: ["gastro", "gastrointestinal", "digestive", "ulcer", "reflux", "antacid", "constipation", "diarrhea", "diarrhoea", "bowel", "probiotic"],
  },
  {
    slugs: ["pain-and-fever"],
    keywords: ["pain", "fever", "analgesic", "anti inflammatory", "anti-inflammatory", "migraine", "paracetamol", "ibuprofen"],
  },
  {
    slugs: ["mother-and-baby"],
    keywords: ["pregnancy", "lactation", "prenatal", "postnatal", "infant", "baby", "maternal", "breastfeeding"],
  },
  {
    slugs: ["personal-care"],
    keywords: ["soap", "shampoo", "mouthwash", "toothpaste", "cleanser", "hygiene", "wash", "personal care"],
  },
  {
    slugs: ["vitamins-and-supplements"],
    keywords: ["vitamin", "supplement", "mineral", "nutraceutical", "nutrition", "folic acid", "zinc", "iron", "multivitamin"],
  },
];

function buildHaystack(input: CategoryClassifierInput) {
  return normalizeCatalogText(
    [
      input.name,
      input.genericName,
      input.dosageForm,
      input.description,
      input.indications,
      input.therapeuticClass,
      input.pregnancyLactation,
      input.precautionsWarnings,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

type CatalogCategorySource = {
  canonicalName?: string | null;
  dosageForm?: string | null;
  description?: string | null;
  indications?: string | null;
  therapeuticClass?: string | null;
  pregnancyLactation?: string | null;
  precautionsWarnings?: string | null;
  generic?: {
    name?: string | null;
  } | null;
};

export function getCategoryClassifierInputFromCatalogItem(item: CatalogCategorySource): CategoryClassifierInput {
  return {
    name: item.canonicalName,
    genericName: item.generic?.name,
    dosageForm: item.dosageForm,
    description: item.description,
    indications: item.indications,
    therapeuticClass: item.therapeuticClass,
    pregnancyLactation: item.pregnancyLactation,
    precautionsWarnings: item.precautionsWarnings,
  };
}

export function getCategorySlugsForCatalogItem(input: CategoryClassifierInput) {
  const haystack = buildHaystack(input);
  const matches = categoryRules
    .filter((rule) => rule.keywords.some((keyword) => haystack.includes(normalizeCatalogText(keyword))))
    .flatMap((rule) => rule.slugs);

  return matches.length ? [...new Set(matches)] : ["general-medicine"];
}

export function catalogItemMatchesCategorySlug(input: CategoryClassifierInput, slug: string) {
  return getCategorySlugsForCatalogItem(input).includes(slug);
}
