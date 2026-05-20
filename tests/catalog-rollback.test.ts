import test from "node:test";
import assert from "node:assert/strict";

import { determineRollbackMode } from "@/lib/catalog/import-workflow";

test("rollback mode restores when a pre-publish snapshot exists", () => {
  assert.equal(
    determineRollbackMode({
      id: "med_1",
    } as never),
    "RESTORE",
  );
});

test("rollback mode unpublishes when record was created by the job", () => {
  assert.equal(determineRollbackMode(null), "UNPUBLISH");
});
