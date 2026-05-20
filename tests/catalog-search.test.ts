import test from "node:test";
import assert from "node:assert/strict";

import { buildMedicineCatalogWhere, tokenizeSearchQuery } from "@/lib/catalog/search";

test("search tokenization normalizes and trims noisy query input", () => {
  assert.deepEqual(tokenizeSearchQuery("  Napa   Extra 500MG  "), ["napa", "extra", "500mg"]);
});

test("search where clause includes published filter and source filter", () => {
  const where = buildMedicineCatalogWhere({ q: "napa extra", source: "MEDEX", page: 1, pageSize: 12 });

  assert.ok("AND" in where);
  const clauses = (where as { AND: unknown[] }).AND;
  assert.ok(Array.isArray(clauses));
  assert.ok(clauses.some((item) => JSON.stringify(item).includes("publishedAt")));
  assert.ok(clauses.some((item) => JSON.stringify(item).includes("MEDEX")));
});
