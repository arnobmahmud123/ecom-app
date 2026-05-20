import test from "node:test";
import assert from "node:assert/strict";

import { buildStagingDraft, computeRetryDelayMs } from "@/lib/catalog/import-workflow";

test("buildStagingDraft normalizes identity and preserves source metadata", () => {
  const draft = buildStagingDraft({
    source: "MEDEX",
    sourceUrl: "https://medex.com.bd/brands/1/example",
    sourceExternalId: "1",
    brandName: "Napa Extra",
    genericName: "Paracetamol + Caffeine",
    strength: "500 mg + 65 mg",
    dosageForm: "Tab",
    companyName: "Beximco Pharma",
    indications: "Fever and pain.",
    imageUrl: "https://example.com/a.jpg",
    imageUrls: ["https://example.com/a.jpg", "https://example.com/b.jpg"],
    raw: {
      prescriptionRequired: false,
    },
  });

  assert.equal(draft.duplicateKey, "napa extra::paracetamol + caffeine::500 mg + 65 mg::tablet::beximco pharma");
  assert.equal(draft.normalizedDosageForm, "tablet");
  assert.equal(draft.prescriptionRequired, false);
  assert.deepEqual(draft.imageUrls, ["https://example.com/a.jpg", "https://example.com/b.jpg"]);
  assert.match(draft.searchDocument, /fever and pain/);
  assert.ok(draft.sourceChecksum.length > 20);
});

test("computeRetryDelayMs backs off and caps at thirty minutes", () => {
  assert.equal(computeRetryDelayMs(1), 60_000);
  assert.equal(computeRetryDelayMs(2), 120_000);
  assert.equal(computeRetryDelayMs(6), 1_800_000);
  assert.equal(computeRetryDelayMs(9), 1_800_000);
});

test("buildStagingDraft truncates oversized search documents for indexed catalog storage", () => {
  const longParagraph = "acetaminophen ".repeat(400);
  const draft = buildStagingDraft({
    source: "OPENFDA",
    sourceUrl: "https://api.fda.gov/drug/label.json?search=set_id%3A%22123%22&limit=1",
    sourceExternalId: "123",
    brandName: "Long Label",
    genericName: "Acetaminophen",
    dosageForm: "Tablet",
    companyName: "Reference Labs",
    description: longParagraph,
    indications: longParagraph,
    dosageAdministration: longParagraph,
    raw: {},
  });

  assert.ok(draft.searchDocument.length <= 1800);
});
