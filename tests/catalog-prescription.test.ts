import test from "node:test";
import assert from "node:assert/strict";

import { resolvePrescriptionGate } from "@/lib/catalog/prescription";

test("prescription gate approves checkout when submission covers Rx cart items", () => {
  const result = resolvePrescriptionGate(
    [
      { productId: "rx_1", quantity: 2, prescriptionRequired: true },
      { productId: "otc_1", quantity: 1, prescriptionRequired: false },
    ],
    [
      {
        id: "submission_1",
        status: "APPROVED",
        expiresAt: new Date(Date.now() + 60_000),
        items: [{ productId: "rx_1", quantity: 2 }],
      },
    ],
  );

  assert.equal(result.allowed, true);
  assert.equal(result.status, "APPROVED");
  assert.equal(result.approvedSubmissionId, "submission_1");
});

test("prescription gate blocks checkout when only pending submission exists", () => {
  const result = resolvePrescriptionGate(
    [{ productId: "rx_1", quantity: 1, prescriptionRequired: true }],
    [{ id: "submission_2", status: "PENDING", items: [{ productId: "rx_1", quantity: 1 }] }],
  );

  assert.equal(result.allowed, false);
  assert.equal(result.status, "PENDING");
});
