import type { StorefrontLanguage } from "@/lib/storefront-language";

const exactBanglaTerms: Record<string, string> = {
  "Allergy & Asthma": "অ্যালার্জি ও হাঁপানি",
  "Allergy & Respiratory": "অ্যালার্জি ও শ্বাসতন্ত্র",
  Antibiotic: "অ্যান্টিবায়োটিক",
  "Bone & Joint": "হাড় ও জয়েন্ট",
  Cardiovascular: "হৃদ্‌রোগ ও রক্তনালি",
  "Cold & Cough": "সর্দি ও কাশি",
  Dermatology: "চর্মরোগ",
  Diabetes: "ডায়াবেটিস",
  "Digestive Care": "হজম ও পেটের যত্ন",
  "Eye, Ear & Nasal": "চোখ, কান ও নাক",
  Gastrointestinal: "গ্যাস্ট্রোইনটেস্টাইনাল",
  "General Medicine": "সাধারণ ওষুধ",
  "Mother & Baby": "মা ও শিশু",
  Oncology: "ক্যানসার চিকিৎসা",
  "Pain & Fever": "ব্যথা ও জ্বর",
  "Personal Care": "ব্যক্তিগত যত্ন",
  "Respiratory & Allergy": "শ্বাসতন্ত্র ও অ্যালার্জি",
  "Vitamins & Supplements": "ভিটামিন ও সাপ্লিমেন্ট",
  Tablet: "ট্যাবলেট",
  Tablets: "ট্যাবলেট",
  Capsule: "ক্যাপসুল",
  Capsules: "ক্যাপসুল",
  Cream: "ক্রিম",
  Ointment: "অয়েন্টমেন্ট",
  Syrup: "সিরাপ",
  Suspension: "সাসপেনশন",
  Drops: "ড্রপ",
  Injection: "ইনজেকশন",
  Lotion: "লোশন",
  Gel: "জেল",
  Powder: "পাউডার",
  Solution: "সলিউশন",
  Inhaler: "ইনহেলার",
  Spray: "স্প্রে",
  Shampoo: "শ্যাম্পু",
  Soap: "সাবান",
  Oral: "ওরাল",
  Pack: "প্যাক",
  "Eye Drop": "আই ড্রপ",
  "Eye Drops": "আই ড্রপ",
  "Nasal Spray": "নাকের স্প্রে",
  "Oral Suspension": "ওরাল সাসপেনশন",
  "Oral Solution": "ওরাল সলিউশন",
  "Topical Cream": "টপিকাল ক্রিম",
  "Topical Ointment": "টপিকাল অয়েন্টমেন্ট",
};

const sectionLeaderPatterns: RegExp[] = [
  /^\s*\d+\s+description\b[:.\s-]*/i,
  /^\s*\d+\s+indications?(?:\s+and\s+usage)?\b[:.\s-]*/i,
  /^\s*\d+\s+dosage\s+and\s+administration\b[:.\s-]*/i,
  /^\s*\d+\s+contraindications?\b[:.\s-]*/i,
  /^\s*\d+\s+warnings?\b[:.\s-]*/i,
  /^\s*\d+\s+precautions?\b[:.\s-]*/i,
  /^\s*\d+\s+storage(?:\s+conditions?)?\b[:.\s-]*/i,
  /^\s*\d+\s+therapeutic\s+class\b[:.\s-]*/i,
  /^\s*\d+\s+pharmacology\b[:.\s-]*/i,
  /^\s*\d+\s+side\s*effects?\b[:.\s-]*/i,
];

const inlineTermReplacements: Array<[RegExp, string]> = [
  [/\bphosphate binder\b/gi, "ফসফেট বাইন্ডার"],
  [/\bserum phosphorus\b/gi, "সিরাম ফসফরাস"],
  [/\bend stage renal disease\b/gi, "চূড়ান্ত পর্যায়ের কিডনি রোগ"],
  [/\bend stage renal failure\b/gi, "চূড়ান্ত পর্যায়ের কিডনি ব্যর্থতা"],
  [/\brenal disease\b/gi, "কিডনি রোগ"],
  [/\brenal failure\b/gi, "কিডনি ব্যর্থতা"],
  [/\bhyperphosphatemia\b/gi, "হাইপারফসফেটেমিয়া"],
  [/\bchemical name\b/gi, "রাসায়নিক নাম"],
  [/\bmolecular formula\b/gi, "আণবিক সংকেত"],
  [/\bmolecular weight\b/gi, "আণবিক ভর"],
  [/\bstructural formula\b/gi, "গাঠনিক সংকেত"],
  [/\binactive ingredients?\b/gi, "নিষ্ক্রিয় উপাদান"],
  [/\bactive ingredients?\b/gi, "সক্রিয় উপাদান"],
  [/\bside effects?\b/gi, "পার্শ্বপ্রতিক্রিয়া"],
  [/\btherapeutic class\b/gi, "থেরাপিউটিক শ্রেণি"],
  [/\bstorage conditions?\b/gi, "সংরক্ষণ নির্দেশনা"],
  [/\bpregnancy and lactation\b/gi, "গর্ভাবস্থা ও স্তন্যদান"],
  [/\bdosage and administration\b/gi, "ডোজ ও ব্যবহারবিধি"],
  [/\bpharmacology\b/gi, "কার্যপ্রণালি"],
  [/\bdescription\b/gi, "বিবরণ"],
  [/\bindications?(?: and usage)?\b/gi, "ব্যবহার ক্ষেত্র"],
  [/\bcontraindications?\b/gi, "যাদের জন্য প্রযোজ্য নয়"],
  [/\bprecautions?\b/gi, "সতর্কতা"],
  [/\bwarnings?\b/gi, "সতর্কবার্তা"],
  [/\binteractions?\b/gi, "ওষুধের পারস্পরিক প্রতিক্রিয়া"],
  [/\btablet(s)?\b/gi, "ট্যাবলেট"],
  [/\bcapsule(s)?\b/gi, "ক্যাপসুল"],
  [/\bcream\b/gi, "ক্রিম"],
  [/\bointment\b/gi, "অয়েন্টমেন্ট"],
  [/\bsyrup\b/gi, "সিরাপ"],
  [/\bsuspension\b/gi, "সাসপেনশন"],
  [/\bdrop(s)?\b/gi, "ড্রপ"],
  [/\binjection\b/gi, "ইনজেকশন"],
  [/\blotion\b/gi, "লোশন"],
  [/\bgel\b/gi, "জেল"],
  [/\bpowder\b/gi, "পাউডার"],
  [/\bsolution\b/gi, "সলিউশন"],
  [/\bspray\b/gi, "স্প্রে"],
  [/\binhaler\b/gi, "ইনহেলার"],
  [/\boral paste\b/gi, "মুখে ব্যবহারের পেস্ট"],
  [/\bpaste\b/gi, "পেস্ট"],
  [/\boral\b/gi, "মুখে সেবনযোগ্য"],
  [/\btopical\b/gi, "ত্বকে ব্যবহারের"],
  [/\bophthalmic\b/gi, "চোখে ব্যবহারের"],
  [/\bnasal\b/gi, "নাকের"],
  [/\bdoctor\b/gi, "চিকিৎসক"],
  [/\bphysician\b/gi, "চিকিৎসক"],
  [/\bpharmacist\b/gi, "ফার্মাসিস্ট"],
  [/\bprescription\b/gi, "প্রেসক্রিপশন"],
  [/\bchildren\b/gi, "শিশু"],
  [/\badults\b/gi, "প্রাপ্তবয়স্ক"],
  [/\bfever\b/gi, "জ্বর"],
  [/\bpain\b/gi, "ব্যথা"],
  [/\bcough\b/gi, "কাশি"],
  [/\bcold\b/gi, "সর্দি"],
  [/\ballergy\b/gi, "অ্যালার্জি"],
  [/\basthma\b/gi, "হাঁপানি"],
  [/\bdiabetes\b/gi, "ডায়াবেটিস"],
  [/\binfection\b/gi, "সংক্রমণ"],
  [/\binflammation\b/gi, "প্রদাহ"],
  [/\bwith food\b/gi, "খাবারের সাথে"],
  [/\bbefore meals\b/gi, "খাওয়ার আগে"],
  [/\bafter meals\b/gi, "খাওয়ার পরে"],
  [/\bon an empty stomach\b/gi, "খালি পেটে"],
  [/\bonce daily\b/gi, "দিনে ১ বার"],
  [/\btwice daily\b/gi, "দিনে ২ বার"],
  [/\bthree times daily\b/gi, "দিনে ৩ বার"],
  [/\bfour times daily\b/gi, "দিনে ৪ বার"],
  [/\bhard gelatin capsule shell\b/gi, "হার্ড জেলাটিন ক্যাপসুল শেল"],
  [/\bblue opaque cap\b/gi, "নীল অস্বচ্ছ ক্যাপ"],
  [/\bwhite opaque body\b/gi, "সাদা অস্বচ্ছ বডি"],
  [/\bfilled with\b/gi, "ভরা থাকে"],
  [/\bcontrol of\b/gi, "নিয়ন্ত্রণে"],
  [/\bpregnancy category\b/gi, "গর্ভাবস্থার ঝুঁকি শ্রেণি"],
  [/\bpregnant women\b/gi, "গর্ভবতী নারী"],
  [/\bnursing woman\b/gi, "স্তন্যদানকারী মা"],
  [/\bbreastfed infant\b/gi, "দুধপানরত শিশু"],
  [/\bbreast-feed(?:ing)?\b/gi, "বুকের দুধ খাওয়ানো"],
  [/\bhuman milk\b/gi, "মাতৃদুগ্ধ"],
  [/\blactating rats\b/gi, "দুগ্ধদানকারী ইঁদুর"],
  [/\baphthous ulcers?\b/gi, "অ্যাফথাস আলসার"],
  [/\bulcers?\b/gi, "আলসার"],
  [/\bfinger tips?\b/gi, "আঙুলের ডগা"],
  [/\bwell controlled studies\b/gi, "নিয়ন্ত্রিত গবেষণা"],
  [/\badverse fetal effects\b/gi, "ভ্রূণের ক্ষতিকর প্রভাব"],
  [/\bthis drug\b/gi, "এই ওষুধ"],
  [/\bonly if\b/gi, "শুধু তখনই"],
  [/\bnot known to be harmful\b/gi, "ক্ষতিকর বলে জানা যায়নি"],
  [/\bmay cause fetal harm\b/gi, "ভ্রূণের ক্ষতি করতে পারে"],
  [/\bcontraindicated during pregnancy\b/gi, "গর্ভাবস্থায় ব্যবহার নিষিদ্ধ"],
  [/\bexcreted in human milk\b/gi, "মাতৃদুগ্ধে নিঃসৃত হয়"],
  [/\bhas not been established\b/gi, "প্রতিষ্ঠিত হয়নি"],
];

const sentenceTransformers: Array<{
  pattern: RegExp;
  replace: (...match: string[]) => string;
}> = [
  {
    pattern: /^(.+?) acts as (?:a|an) (.+?)[.?!]?$/i,
    replace: (_full, subject, role) => `${subject} ${role} হিসেবে কাজ করে।`,
  },
  {
    pattern: /^Its chemical name is (.+?)[.?!]?$/i,
    replace: (_full, name) => `এর রাসায়নিক নাম ${name}।`,
  },
  {
    pattern: /^Pregnancy:\s*(.+?)[.?!]?$/i,
    replace: (_full, value) => `গর্ভাবস্থা: ${stripTerminalPunctuation(translateSentenceToBangla(value))}।`,
  },
  {
    pattern: /^Lactation(?:\s*\(Breastfeeding\))?:\s*(.+?)[.?!]?$/i,
    replace: (_full, value) => `স্তন্যদান: ${stripTerminalPunctuation(translateSentenceToBangla(value))}।`,
  },
  {
    pattern: /^Pregnancy Category ([A-Z])\.?$/i,
    replace: (_full, category) => `গর্ভাবস্থার ঝুঁকি শ্রেণি: ক্যাটাগরি ${category}।`,
  },
  {
    pattern: /^There are no adequate and well controlled studies in pregnant women\.?$/i,
    replace: () => "গর্ভবতী নারীদের ওপর পর্যাপ্ত ও নিয়ন্ত্রিত গবেষণা নেই।",
  },
  {
    pattern: /^This drug should be used during pregnancy only if clearly needed\.?$/i,
    replace: () => "স্পষ্টভাবে প্রয়োজন হলে তবেই গর্ভাবস্থায় এই ওষুধ ব্যবহার করা উচিত।",
  },
  {
    pattern: /^So this drug should be used during pregnancy only if clearly needed\.?$/i,
    replace: () => "স্পষ্টভাবে প্রয়োজন হলে তবেই গর্ভাবস্থায় এই ওষুধ ব্যবহার করা উচিত।",
  },
  {
    pattern: /^No adverse fetal effects were observed during teratological studies on animals, but there are no adequate and well-controlled studies in pregnant women\.?$/i,
    replace: () =>
      "প্রাণীর ওপর টেরাটোলজিক্যাল গবেষণায় ভ্রূণের ক্ষতিকর প্রভাব দেখা যায়নি, তবে গর্ভবতী নারীদের ওপর পর্যাপ্ত ও নিয়ন্ত্রিত গবেষণা নেই।",
  },
  {
    pattern:
      /^(.+?) was found in the milk of lactating rats; therefore,? caution should be exercised when administering (.+?) to a nursing woman\.?$/i,
    replace: (_full, drugName, administrationText) =>
      `দুগ্ধদানকারী ইঁদুরের দুধে ${drugName} পাওয়া গেছে; তাই স্তন্যদানকারী মায়ের ক্ষেত্রে ${administrationText} ব্যবহার করার সময় সতর্ক থাকতে হবে।`,
  },
  {
    pattern: /^Not known to be harmful\.?$/i,
    replace: () => "ক্ষতিকর বলে জানা যায়নি।",
  },
  {
    pattern: /^Present in milk but not known to be harmful\.?$/i,
    replace: () => "মায়ের দুধে যেতে পারে, তবে ক্ষতিকর বলে জানা যায়নি।",
  },
  {
    pattern: /^Safe use of this combination during pregnancy has not been established\.?$/i,
    replace: () => "গর্ভাবস্থায় এই সংমিশ্রণের নিরাপদ ব্যবহার এখনো প্রতিষ্ঠিত হয়নি।",
  },
  {
    pattern: /^Safety of (.+?) in human pregnancy has not been established\.?$/i,
    replace: (_full, subject) => `মানুষের গর্ভাবস্থায় ${subject} কতটা নিরাপদ, তা এখনো প্রতিষ্ঠিত হয়নি।`,
  },
  {
    pattern: /^(.+?) should be used in pregnancy only if the potential benefit justifies the potential risk to the fetus\.?$/i,
    replace: (_full, drugName) =>
      `গর্ভাবস্থায় ${drugName} কেবল তখনই ব্যবহার করা উচিত, যখন মায়ের সম্ভাব্য উপকার ভ্রূণের সম্ভাব্য ঝুঁকির চেয়ে বেশি হয়।`,
  },
  {
    pattern:
      /^The combination of (.+?) should not be used during pregnancy unless the potential benefit justifies the potential risk to the fetus\.?$/i,
    replace: (_full, subject) =>
      `গর্ভাবস্থায় ${subject} সংমিশ্রণ ব্যবহার করা উচিত নয়, যদি না মায়ের সম্ভাব্য উপকার ভ্রূণের সম্ভাব্য ঝুঁকির চেয়ে বেশি হয়।`,
  },
  {
    pattern: /^(.+?) may cause fetal harm when administered to a pregnant woman and is contraindicated during pregnancy\.?$/i,
    replace: (_full, drugName) => `গর্ভবতী নারীর ক্ষেত্রে ${drugName} ভ্রূণের ক্ষতি করতে পারে, তাই গর্ভাবস্থায় এটি ব্যবহার নিষিদ্ধ।`,
  },
  {
    pattern: /^It is not known whether this drug is excreted in human milk\.?$/i,
    replace: () => "এই ওষুধ মাতৃদুগ্ধে নিঃসৃত হয় কি না তা জানা নেই।",
  },
  {
    pattern: /^The safety of this combination in the infant is not known\.?$/i,
    replace: () => "শিশুর ক্ষেত্রে এই সংমিশ্রণের নিরাপত্তা সম্পর্কে নিশ্চিত তথ্য নেই।",
  },
  {
    pattern: /^Patients should be advised not to breast-feed\.?$/i,
    replace: () => "রোগীকে বুকের দুধ খাওয়ানো থেকে বিরত থাকতে বলা উচিত।",
  },
  {
    pattern: /^Women should not breast-feed during treatment with this combination\.?$/i,
    replace: () => "এই সংমিশ্রণ ব্যবহারের সময় বুকের দুধ খাওয়ানো উচিত নয়।",
  },
  {
    pattern: /^Women should not breast-feed during treatment with (.+?)\.?$/i,
    replace: (_full, drugName) => `${drugName} ব্যবহারের সময় বুকের দুধ খাওয়ানো উচিত নয়।`,
  },
  {
    pattern:
      /^Patients should be advised that if they become pregnant during therapy or intend to become pregnant they should communicate with their physicians about the desirability of discontinuing the drug\.?$/i,
    replace: () =>
      "চিকিৎসার সময় গর্ভবতী হলে বা গর্ভধারণের পরিকল্পনা থাকলে রোগীকে দ্রুত চিকিৎসককে জানাতে হবে, যাতে ওষুধ চালিয়ে যাওয়া বা বন্ধ করার বিষয়ে সিদ্ধান্ত নেওয়া যায়।",
  },
  {
    pattern: /^As a general rule, nursing should not be undertaken while a patient is on a drug, since many drugs are excreted in human milk\.?$/i,
    replace: () => "সাধারণ নিয়ম হিসেবে, ওষুধ চলাকালে বুকের দুধ খাওয়ানো ঠিক নয়, কারণ অনেক ওষুধই মাতৃদুগ্ধে নিঃসৃত হয়।",
  },
  {
    pattern: /^(.+?) should be used only if clearly needed during pregnancy and lactation\.?$/i,
    replace: (_full, subject) => `গর্ভাবস্থা ও স্তন্যদানের সময় ${subject} কেবল খুব প্রয়োজন হলে ব্যবহার করা উচিত।`,
  },
  {
    pattern:
      /^Anyone considering the use of this combination in a child or adolescent must balance the potential risks with the clinical need\.?$/i,
    replace: () => "শিশু বা কিশোরের ক্ষেত্রে এই সংমিশ্রণ ব্যবহারের আগে সম্ভাব্য ঝুঁকি ও চিকিৎসাগত প্রয়োজন দুটিই ভেবে সিদ্ধান্ত নিতে হবে।",
  },
  {
    pattern: /^Use in children and adolescents\.?$/i,
    replace: () => "শিশু ও কিশোরদের ক্ষেত্রে ব্যবহারের বিষয়ে অতিরিক্ত সতর্কতা প্রয়োজন।",
  },
  {
    pattern: /^Safety and effectiveness in the pediatric population have not been established\.?$/i,
    replace: () => "শিশুদের ক্ষেত্রে এর নিরাপত্তা ও কার্যকারিতা এখনো প্রতিষ্ঠিত হয়নি।",
  },
  {
    pattern: /^(.+?) is contraindicated during lactation\.?$/i,
    replace: (_full, drugName) => `স্তন্যদানের সময় ${drugName} ব্যবহার নিষিদ্ধ।`,
  },
  {
    pattern: /^Although there is epidemiological evidence of the safety of paracetamol in pregnancy and lactation, medical advice should be sought before using this product\.?$/i,
    replace: () =>
      "গর্ভাবস্থা ও স্তন্যদানে প্যারাসিটামল তুলনামূলকভাবে নিরাপদ বলে কিছু তথ্য থাকলেও, এই পণ্য ব্যবহার করার আগে অবশ্যই চিকিৎসকের পরামর্শ নিতে হবে।",
  },
  {
    pattern: /^Its molecular formula is (.+?), and its molecular weight is (.+?)[.?!]?$/i,
    replace: (_full, formula, weight) => `এর আণবিক সংকেত ${formula} এবং আণবিক ভর ${weight}।`,
  },
  {
    pattern: /^Its structural formula is:?\s*(.+?)[.?!]?$/i,
    replace: (_full, formula) => `এর গাঠনিক সংকেত: ${formula}।`,
  },
  {
    pattern: /^Each (capsule|tablet|vial|ampoule|ml|gram|sachet) contains (.+?)[.?!]?$/i,
    replace: (_full, unit, value) => `প্রতি ${applyInlineTermReplacements(unit)} ${value} থাকে।`,
  },
  {
    pattern: /^Each gram (.+?) contains (.+?)[.?!]?$/i,
    replace: (_full, subject, value) => `প্রতি গ্রাম ${subject}-এ ${value} থাকে।`,
  },
  {
    pattern: /^The gelatin cap and body have the following inactive ingredients:?\s*(.+?)[.?!]?$/i,
    replace: (_full, value) => `ক্যাপসুলের জেলাটিন ক্যাপ ও বডিতে এই নিষ্ক্রিয় উপাদানগুলো আছে: ${value}।`,
  },
  {
    pattern: /^(.+?) are administered orally for the control of (.+?)[.?!]?$/i,
    replace: (_full, subject, condition) => `${subject} মুখে সেবন করা হয় ${condition} নিয়ন্ত্রণে।`,
  },
  {
    pattern: /^(.+?) is a phosphate binder indicated to reduce serum phosphorus in patients with (.+?)[.?!]?$/i,
    replace: (_full, subject, condition) => `${subject} একটি ফসফেট বাইন্ডার, যা ${condition} থাকা রোগীর সিরাম ফসফরাস কমাতে ব্যবহার করা হয়।`,
  },
  {
    pattern: /^Carton of (\d+) tablets? in blister\.?$/i,
    replace: (_full, count) => `ব্লিস্টারে ${toBanglaDigits(count)}টি ট্যাবলেটের কার্টন।`,
  },
  {
    pattern: /^Tube of (\d+(?:\.\d+)?)\s*g\.?$/i,
    replace: (_full, amount) => `${toBanglaDigits(amount)} গ্রাম টিউব।`,
  },
  {
    pattern: /^Bottle containing (\d+(?:\.\d+)?)\s*ml (.+)$/i,
    replace: (_full, amount, rest) => `${toBanglaDigits(amount)} মি.লি. বোতল, ${rest}।`,
  },
  {
    pattern: /^Keep out of reach of children\.?$/i,
    replace: () => "শিশুদের নাগালের বাইরে রাখুন।",
  },
  {
    pattern: /^Store below 30 ?°?C\.?$/i,
    replace: () => "৩০° সেলসিয়াসের নিচে সংরক্ষণ করুন।",
  },
  {
    pattern: /^Store in a cool and dry place\.?$/i,
    replace: () => "শীতল ও শুষ্ক স্থানে সংরক্ষণ করুন।",
  },
  {
    pattern: /^Apply the paste as soon as possible after noticing the symptoms of an aphthous ulcer\.?$/i,
    replace: () => "অ্যাফথাস আলসারের উপসর্গ দেখা দেওয়ার সঙ্গে সঙ্গে যত দ্রুত সম্ভব পেস্টটি লাগান।",
  },
  {
    pattern: /^Continue to use the paste four times daily, preferably following oral hygiene after breakfast, lunch, dinner, and at bedtime\.?$/i,
    replace: () => "প্রতিদিন ৪ বার পেস্ট ব্যবহার চালিয়ে যান; সম্ভব হলে সকাল, দুপুর, রাতের খাবারের পর এবং ঘুমানোর আগে মুখ পরিষ্কার করে ব্যবহার করুন।",
  },
  {
    pattern: /^Dry the ulcer ?\(?(?:s)?\)? by gently patting it with a soft, clean cloth\.?$/i,
    replace: () => "নরম ও পরিষ্কার কাপড় দিয়ে আলতোভাবে চাপ দিয়ে আলসারের জায়গাটি শুকিয়ে নিন।",
  },
  {
    pattern: /^Wash hands before applying\.?$/i,
    replace: () => "ব্যবহারের আগে হাত ধুয়ে নিন।",
  },
  {
    pattern: /^(?:Moister|Moisten) the tip of the index finger\.?$/i,
    replace: () => "তর্জনীর ডগা সামান্য ভিজিয়ে নিন।",
  },
  {
    pattern: /^Squeeze a dab of paste approximately 1 ?\/4 inch \(0\.5 cm\) on to a finger tip\.?$/i,
    replace: () => "আঙুলের ডগায় প্রায় ১/৪ ইঞ্চি (০.৫ সেমি) পরিমাণ পেস্ট নিন।",
  },
  {
    pattern: /^Gently dab the paste on to the ulcer\.?$/i,
    replace: () => "আলসারের ওপর আলতো করে পেস্ট লাগান।",
  },
  {
    pattern: /^Repeat the process if more than one ulcer\.?$/i,
    replace: () => "একাধিক আলসার থাকলে একইভাবে প্রতিটি স্থানে লাগান।",
  },
  {
    pattern: /^Wash hands when done applying\.?$/i,
    replace: () => "ব্যবহার শেষে আবার হাত ধুয়ে নিন।",
  },
  {
    pattern: /^Wash hands immediately after applying (.+?) directly to ulcers with the finger tips\.?$/i,
    replace: (_full, medicine) => `আঙুলের ডগা দিয়ে সরাসরি আলসারের স্থানে ${medicine} লাগানোর পর সঙ্গে সঙ্গে হাত ধুয়ে নিন।`,
  },
  {
    pattern: /^Wash eyes promptly if they should come in contact with the paste\.?$/i,
    replace: () => "পেস্ট চোখে লাগলে সঙ্গে সঙ্গে চোখ ধুয়ে ফেলুন।",
  },
  {
    pattern: /^Use the paste until the ulcer heals\.?$/i,
    replace: () => "আলসার ভালো না হওয়া পর্যন্ত পেস্ট ব্যবহার করুন।",
  },
  {
    pattern: /^If significant healing or pain relief has not occurred in 10 days\.?$/i,
    replace: () => "১০ দিনের মধ্যে উল্লেখযোগ্য উন্নতি বা ব্যথা কমে না গেলে চিকিৎসকের পরামর্শ নিন।",
  },
  {
    pattern: /^Consultation with the physician is required\.?$/i,
    replace: () => "চিকিৎসকের পরামর্শ নেওয়া প্রয়োজন।",
  },
  {
    pattern: /^Or,? as directed by the registered physician\.?$/i,
    replace: () => "অথবা নিবন্ধিত চিকিৎসকের পরামর্শ অনুযায়ী ব্যবহার করুন।",
  },
];

const meaningfulPackPatterns = [
  /\b(?:carton|box|bottle|tube|strip|blister|pack|packet|vial|ampoule|sachet)\b/i,
  /\bEach (?:tablet|capsule|vial|ampoule|ml|gram|sachet)\b/i,
  /\bcontains\b/i,
];

function normalizeWhitespace(text: string) {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripTerminalPunctuation(value: string) {
  return value.replace(/[.?!।]+$/g, "").trim();
}

function applyBanglaDigitFormatting(text: string) {
  return text
    .replace(/\b(\d+(?:\.\d+)?)\s*mg\b/gi, (_, amount) => `${toBanglaDigits(amount)} মি.গ্রা.`)
    .replace(/\b(\d+(?:\.\d+)?)\s*mcg\b/gi, (_, amount) => `${toBanglaDigits(amount)} মাইক্রোগ্রা.`)
    .replace(/\b(\d+(?:\.\d+)?)\s*g\b/gi, (_, amount) => `${toBanglaDigits(amount)} গ্রাম`)
    .replace(/\b(\d+(?:\.\d+)?)\s*ml\b/gi, (_, amount) => `${toBanglaDigits(amount)} মি.লি.`)
    .replace(/\b(\d+(?:\.\d+)?)\s*l\b/gi, (_, amount) => `${toBanglaDigits(amount)} লিটার`)
    .replace(/\b(\d+(?:\.\d+)?)\s*%\b/g, (_, amount) => `${toBanglaDigits(amount)}%`)
    .replace(/\bNo Data\b/gi, "তথ্য পাওয়া যায়নি");
}

function applyInlineTermReplacements(value: string) {
  let next = value;
  for (const [pattern, replacement] of inlineTermReplacements) {
    next = next.replace(pattern, replacement);
  }
  return applyBanglaDigitFormatting(next);
}

export function toBanglaDigits(value: string | number) {
  return String(value).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)] ?? digit);
}

export function cleanClinicalSourceCopy(value?: string | null) {
  if (!value) return "";

  let next = normalizeWhitespace(
    value
      .replace(/\r\n/g, "\n")
      .replace(/\s*•\s*/g, "\n• ")
      .replace(/adolescentsSafety and effectiveness/gi, "adolescents. Safety and effectiveness")
      .replace(/\s+(\d+\.)\s+(?=[A-Z])/g, "\n$1 ")
      .replace(/([a-z0-9%])\. (?=[A-Z0-9])/g, "$1.\n\n")
      .replace(/[ \t]+\n/g, "\n"),
  );

  for (const pattern of sectionLeaderPatterns) {
    next = next.replace(pattern, "");
  }

  next = next
    .replace(/^\s*[-:]+\s*/, "")
    .replace(/\b(?:the drug product meets USP Dissolution Test \d+)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return next;
}

function splitTranslationSegments(value: string) {
  return cleanClinicalSourceCopy(value)
    .split(/\n{2,}|\n+|(?<=[.?!])\s+(?=[A-Z0-9"])/)
    .map((segment) => segment.trim())
    .filter(Boolean);
}

function ensureSentencePunctuation(value: string) {
  const trimmed = value.replace(/[.?!।]+$/g, "").trim();
  return trimmed ? `${trimmed}।` : "";
}

function translateSentenceToBangla(sentence: string) {
  const original = sentence.trim();
  if (!original) return "";

  for (const transformer of sentenceTransformers) {
    const match = original.match(transformer.pattern);
    if (match) {
      return ensureSentencePunctuation(normalizeWhitespace(applyInlineTermReplacements(transformer.replace(...match))));
    }
  }

  let next = original
    .replace(/\bThere are no adequate and well controlled studies\b/gi, "পর্যাপ্ত ও নিয়ন্ত্রিত গবেষণা নেই")
    .replace(/\bThere are no adequate and well-controlled studies\b/gi, "পর্যাপ্ত ও নিয়ন্ত্রিত গবেষণা নেই")
    .replace(/\bused for\b/gi, "ব্যবহার করা হয়")
    .replace(/\bindicated for\b/gi, "ব্যবহার করা হয়")
    .replace(/\bindicated to\b/gi, "ব্যবহার করা হয়")
    .replace(/\btreatment of\b/gi, "চিকিৎসায়")
    .replace(/\bprevention of\b/gi, "প্রতিরোধে")
    .replace(/\bmanagement of\b/gi, "নিয়ন্ত্রণে")
    .replace(/\brelief of\b/gi, "উপশমে")
    .replace(/\bshould be taken\b/gi, "সেবন করা উচিত")
    .replace(/\bshould be used\b/gi, "ব্যবহার করা উচিত")
    .replace(/\bconsult your doctor\b/gi, "চিকিৎসকের পরামর্শ নিন")
    .replace(/\bconsult a doctor\b/gi, "চিকিৎসকের পরামর্শ নিন")
    .replace(/\bconsult your physician\b/gi, "চিকিৎসকের পরামর্শ নিন")
    .replace(/\bconsult a physician\b/gi, "চিকিৎসকের পরামর্শ নিন")
    .replace(/\bconsult a pharmacist\b/gi, "ফার্মাসিস্টের পরামর্শ নিন")
    .replace(/\buse with caution\b/gi, "সতর্কতার সাথে ব্যবহার করুন")
    .replace(/\bnot recommended\b/gi, "সাধারণত পরামর্শযোগ্য নয়")
    .replace(/\bkeep out of reach of children\b/gi, "শিশুদের নাগালের বাইরে রাখুন")
    .replace(/\bif symptoms persist\b/gi, "উপসর্গ অব্যাহত থাকলে")
    .replace(/\bcaution should be exercised\b/gi, "সতর্কতা অবলম্বন করা উচিত")
    .replace(/\bis administered orally\b/gi, "মুখে সেবন করা হয়")
    .replace(/\bare administered orally\b/gi, "মুখে সেবন করা হয়")
    .replace(/\btherefore\b/gi, "তাই")
    .replace(/\bhowever\b/gi, "তবে")
    .replace(/\bsafe use\b/gi, "নিরাপদ ব্যবহার")
    .replace(/\bthis combination\b/gi, "এই সংমিশ্রণ")
    .replace(/\bin the infant\b/gi, "শিশুর ক্ষেত্রে")
    .replace(/\bin human pregnancy\b/gi, "মানুষের গর্ভাবস্থায়")
    .replace(/\bthe potential benefit\b/gi, "সম্ভাব্য উপকার")
    .replace(/\bpotential risk to the fetus\b/gi, "ভ্রূণের সম্ভাব্য ঝুঁকি")
    .replace(/\bcontains\b/gi, "থাকে")
    .replace(/\bcontain\b/gi, "থাকে")
    .replace(/\bacts as\b/gi, "হিসেবে কাজ করে")
    .replace(/\bwas found in\b/gi, "পাওয়া গেছে")
    .replace(/\bduring pregnancy\b/gi, "গর্ভাবস্থায়")
    .replace(/\bclearly needed\b/gi, "স্পষ্টভাবে প্রয়োজন হলে")
    .replace(/\bbecome pregnant during therapy\b/gi, "চিকিৎসার সময় গর্ভবতী হন")
    .replace(/\bintend to become pregnant\b/gi, "গর্ভধারণের পরিকল্পনা করেন")
    .replace(/\bcommunicate with their physicians\b/gi, "চিকিৎসককে জানান")
    .replace(/\bdiscontinuing the drug\b/gi, "ওষুধ বন্ধ করার বিষয়ে")
    .replace(/\band lactation\b/gi, "ও স্তন্যদানকালেও")
    .replace(/\bwash hands immediately after applying\b/gi, "ব্যবহার শেষে সঙ্গে সঙ্গে হাত ধুয়ে নিন")
    .replace(/\bwash hands before applying\b/gi, "ব্যবহারের আগে হাত ধুয়ে নিন")
    .replace(/\bwash hands when done applying\b/gi, "ব্যবহার শেষে আবার হাত ধুয়ে নিন")
    .replace(/\bwash eyes promptly\b/gi, "চোখে লাগলে দ্রুত ধুয়ে ফেলুন")
    .replace(/\bcome in contact with\b/gi, "লেগে গেলে")
    .replace(/\bdirectly to\b/gi, "সরাসরি")
    .replace(/\bis of size\b/gi, "আকারের")
    .replace(/\bequal to\b/gi, "সমপরিমাণ")
    .replace(/\bimprinted with\b/gi, "মুদ্রিত আছে")
    .replace(/\bfor the control of\b/gi, "নিয়ন্ত্রণে")
    .replace(/\bin patients with\b/gi, "যেসব রোগীর")
    .replace(/\bthis medicine\b/gi, "এই ওষুধ")
    .replace(/\bdrug product\b/gi, "ওষুধটি")
    .replace(/\bonly for the use of medical professionals\b/gi, "")
    .replace(/\bit is not known whether\b/gi, "জানা নেই")
    .replace(/\bshould not be undertaken\b/gi, "করা উচিত নয়");

  next = applyInlineTermReplacements(next);
  next = normalizeWhitespace(next);

  if (next === original) {
    return ensureSentencePunctuation(applyBanglaDigitFormatting(next));
  }

  return ensureSentencePunctuation(next);
}

export function localizeNamedEntity(value?: string | null, language: StorefrontLanguage = "en") {
  if (!value) return "";

  const cleaned = normalizeWhitespace(value);
  if (language === "en") return cleaned;

  const exact = exactBanglaTerms[cleaned];
  return exact ? applyBanglaDigitFormatting(exact) : applyBanglaDigitFormatting(cleaned);
}

export function localizeShortMedicineText(value?: string | null, language: StorefrontLanguage = "en") {
  if (!value) return "";

  const cleaned = cleanClinicalSourceCopy(value).split(/\n+/)[0]?.trim() ?? "";
  if (language === "en") return cleaned;

  const exact = exactBanglaTerms[cleaned];
  if (exact) return applyBanglaDigitFormatting(exact);

  return normalizeWhitespace(applyInlineTermReplacements(cleaned));
}

export function compactMedicineMetaValue(value?: string | null) {
  if (!value) return "";

  const cleaned = extractMeaningfulPackInfo(value)
    .split(/\n+/)
    .map((line) => line.trim())
    .find(Boolean) ?? "";

  if (!cleaned) return "";
  if (cleaned.length > 72) return "";
  if (cleaned.split(/\s+/).length > 10) return "";

  return cleaned;
}

export function extractMeaningfulPackInfo(value?: string | null) {
  if (!value) return "";

  const lines = cleanClinicalSourceCopy(value)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) return "";

  const meaningfulLines = lines.filter((line) => meaningfulPackPatterns.some((pattern) => pattern.test(line)));
  if (meaningfulLines.length) {
    return meaningfulLines.join("\n\n");
  }

  const firstLine = lines[0] ?? "";
  if (firstLine.length <= 72) {
    return firstLine;
  }

  return "";
}

export function translateMedicineCopyToBangla(value?: string | null) {
  if (!value) return "";

  const segments = splitTranslationSegments(value);
  if (!segments.length) return "";

  return segments.map(translateSentenceToBangla).join("\n\n");
}

export function localizeSectionValue(value: string | null | undefined, language: StorefrontLanguage = "en") {
  if (!value) return "";

  const cleaned = cleanClinicalSourceCopy(value);
  return language === "bn" ? translateMedicineCopyToBangla(cleaned) : cleaned;
}

export function localizeStockText(stock: number, language: StorefrontLanguage = "en") {
  if (language === "bn") {
    return `স্টকে আছে: ${toBanglaDigits(stock)}`;
  }

  return `Stock available: ${stock}`;
}
