import test from "node:test";
import assert from "node:assert/strict";

import { buildMedicineDuplicateKey } from "@/lib/catalog/normalize";

test("duplicate key normalizes equivalent medicine identity", () => {
  const first = buildMedicineDuplicateKey({
    brandName: "Maxpro 20",
    genericName: "Esomeprazole",
    strength: "20 milligrams",
    dosageForm: "tab",
    manufacturerName: "Renata Ltd.",
  });

  const second = buildMedicineDuplicateKey({
    brandName: " maxpro 20 ",
    genericName: "esomeprazole",
    strength: "20 mg",
    dosageForm: "tablet",
    manufacturerName: "RENATA LTD",
  });

  assert.equal(first, second);
});
