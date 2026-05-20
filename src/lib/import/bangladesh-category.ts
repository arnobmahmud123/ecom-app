type CategoryTarget = {
  name: string;
  slug: string;
  description: string;
  keywords: string[];
};

const categoryRules: CategoryTarget[] = [
  {
    name: "Gastrointestinal",
    slug: "gastrointestinal",
    description: "Gastric, ulcer, reflux, bowel regulation, and digestive care medicines.",
    keywords: ["gastro", "gastrointestinal", "ulcer", "reflux", "antacid", "laxative", "constipation", "diarrhoea", "diarrhea"],
  },
  {
    name: "Pain & Fever",
    slug: "pain-fever",
    description: "Pain relief, inflammation control, and fever management medicines.",
    keywords: ["analgesic", "pain", "fever", "anti inflammatory", "anti-inflammatory", "migraine", "musculoskeletal"],
  },
  {
    name: "Cardiovascular",
    slug: "cardiovascular",
    description: "Blood pressure, cholesterol, and heart health medicines.",
    keywords: ["cardio", "cardiovascular", "hypertension", "anti hypertensive", "anti-hypertensive", "anti anginal", "anti-anginal", "beta blocker", "arb", "lipid", "cholesterol"],
  },
  {
    name: "Diabetes",
    slug: "diabetes",
    description: "Diabetes and blood glucose management medicines.",
    keywords: ["diabetes", "anti diabetic", "anti-diabetic", "glycemic", "glucose", "insulin"],
  },
  {
    name: "Respiratory & Allergy",
    slug: "respiratory-allergy",
    description: "Respiratory, allergy, and asthma medicines.",
    keywords: ["respiratory", "allergy", "allergic", "asthma", "anti histamine", "antihistamine", "bronchodilator", "inhaler", "anti vertigo"],
  },
  {
    name: "Antibiotic",
    slug: "antibiotic",
    description: "Anti-infective and antibiotic medicines.",
    keywords: ["antibiotic", "anti-infective", "anti infective", "anti bacterial", "antibacterial", "antifungal", "antiviral", "cephalosporin", "infection"],
  },
  {
    name: "Dermatology",
    slug: "dermatology",
    description: "Skin, topical, and dermatology medicines.",
    keywords: ["skin care", "skin", "dermat", "topical", "cream", "ointment", "gel", "lotion"],
  },
  {
    name: "Eye, Ear & Nasal",
    slug: "eye-ear-nasal",
    description: "Eye, ear, and nasal care medicines.",
    keywords: ["ophthalmic", "eye", "ear", "nasal", "otic"],
  },
  {
    name: "Vitamins & Supplements",
    slug: "vitamins-supplements",
    description: "Nutritional supplements, vitamins, and mineral support medicines.",
    keywords: ["vitamin", "mineral", "supplement", "nutraceutical", "nutrition", "folic acid", "calcium", "zinc", "iron"],
  },
  {
    name: "Oncology",
    slug: "oncology",
    description: "Cancer-supportive and oncology medicines from official manufacturer catalogs.",
    keywords: ["oncology", "anti-cancer", "anti cancer", "cancer", "tumor", "carcinoma", "chemotherapy"],
  },
];

export function resolveBangladeshCategoryTarget(record: {
  brandName?: string;
  genericName?: string;
  indications?: string;
  therapeuticClass?: string;
  dosageForm?: string;
}) {
  const therapeuticHaystack = [record.therapeuticClass].filter(Boolean).join(" ").toLowerCase();
  const generalHaystack = [record.brandName, record.genericName, record.indications, record.therapeuticClass, record.dosageForm]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const therapeuticMatch = categoryRules.find((rule) =>
    rule.keywords.some((keyword) => therapeuticHaystack.includes(keyword)),
  );
  if (therapeuticMatch) return therapeuticMatch;

  const generalMatch = categoryRules.find((rule) => rule.keywords.some((keyword) => generalHaystack.includes(keyword)));
  if (generalMatch) return generalMatch;

  return {
    name: "General Medicine",
    slug: "general-medicine",
    description: "Bangladesh manufacturer catalog medicines pending local pricing and stock assignment.",
  };
}
