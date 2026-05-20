import test from "node:test";
import assert from "node:assert/strict";

import {
  cleanClinicalSourceCopy,
  compactMedicineMetaValue,
  extractMeaningfulPackInfo,
  localizeNamedEntity,
  localizeSectionValue,
  localizeShortMedicineText,
  toBanglaDigits,
  translateMedicineCopyToBangla,
} from "@/lib/medicine-bangla";

test("toBanglaDigits converts latin numerals", () => {
  assert.equal(toBanglaDigits(12345), "১২৩৪৫");
});

test("localizeShortMedicineText translates common dosage form labels", () => {
  assert.equal(localizeShortMedicineText("Tablet", "bn"), "ট্যাবলেট");
  assert.match(localizeShortMedicineText("20 mg Tablet", "bn"), /২০ মি\.গ্রা\./);
});

test("localizeNamedEntity keeps medicine names readable instead of fake transliteration", () => {
  assert.equal(localizeNamedEntity("Maxpro", "bn"), "Maxpro");
});

test("localizeSectionValue adapts common medical phrases into Bangla", () => {
  const localized = localizeSectionValue(
    "Used for treatment of fever and pain. Consult your doctor if symptoms persist.",
    "bn",
  );

  assert.match(localized, /জ্বর/);
  assert.match(localized, /ব্যথা/);
  assert.match(localized, /চিকিৎসকের পরামর্শ নিন/);
});

test("cleanClinicalSourceCopy strips noisy section prefixes", () => {
  assert.equal(
    cleanClinicalSourceCopy("11 DESCRIPTION Calcium acetate acts as a phosphate binder."),
    "Calcium acetate acts as a phosphate binder.",
  );
});

test("compactMedicineMetaValue suppresses long pack blobs", () => {
  assert.equal(
    compactMedicineMetaValue(
      "Calcium Acetate Calcium Acetate CALCIUM ACETATE CALCIUM CATION SODIUM LAURYL SULFATE SODIUM STEARYL FUMARATE",
    ),
    "",
  );
});

test("extractMeaningfulPackInfo keeps only real packaging lines", () => {
  assert.equal(
    extractMeaningfulPackInfo(
      "Remophos tablet: Each tablet contains Calcium Acetate 667 mg USP.\n\nCarton of 50 tablets in Alu-PVC blister.",
    ),
    "Remophos tablet: Each tablet contains Calcium Acetate 667 mg USP. Carton of 50 tablets in Alu-PVC blister.",
  );
  assert.equal(
    extractMeaningfulPackInfo(
      "Calcium Acetate Calcium Acetate CALCIUM ACETATE CALCIUM CATION SODIUM LAURYL SULFATE SODIUM STEARYL FUMARATE",
    ),
    "",
  );
});

test("translateMedicineCopyToBangla keeps pregnancy and lactation guidance fully readable", () => {
  const localized = translateMedicineCopyToBangla(
    "Pregnancy: Pregnancy category B. No adverse fetal effects were observed during teratological studies on animals, but there are no adequate and well-controlled studies in pregnant women. So this drug should be used during pregnancy only if clearly needed. Lactation: Amlexanox was found in the milk of lactating rats; therefore, caution should be exercised when administering Amlexanox oral paste to a nursing woman. Wash hands immediately after applying Amlexanox oral paste directly to ulcers with the finger tips. Wash eyes promptly if they should come in contact with the paste.",
  );

  assert.doesNotMatch(localized, /\bPregnancy\b|\bLactation\b|\bonly if\b|\bpaste\b/);
  assert.match(localized, /গর্ভাবস্থা/);
  assert.match(localized, /স্তন্যদান/);
  assert.match(localized, /মুখে ব্যবহারের পেস্ট/);
  assert.match(localized, /স্পষ্টভাবে প্রয়োজন হলে তবেই/);
});
