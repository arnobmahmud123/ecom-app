import test from "node:test";
import assert from "node:assert/strict";

import { isStorefrontSafeMedicineImageUrl, resolveStorefrontMedicineImage } from "@/lib/images/medicine-image";

test("isStorefrontSafeMedicineImageUrl rejects pdf-derived thumbnails", () => {
  assert.equal(
    isStorefrontSafeMedicineImageUrl(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Rabeprazole.pdf/page1-1275px-Rabeprazole.pdf.jpg",
    ),
    false,
  );
});

test("resolveStorefrontMedicineImage falls back for suspicious URLs", () => {
  assert.equal(
    resolveStorefrontMedicineImage(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Project_Mercury_-_A_Chronology.pdf/page1-1154px-Project_Mercury_-_A_Chronology.pdf.jpg",
      "Acid Reducer",
    ),
    "/images/medicine-placeholder.svg",
  );
});
