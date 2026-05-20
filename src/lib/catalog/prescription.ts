export type PrescriptionCartItem = {
  productId: string;
  quantity: number;
  prescriptionRequired: boolean;
};

export type PrescriptionSubmissionSnapshot = {
  id: string;
  status: string;
  expiresAt?: Date | null;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
};

export type PrescriptionGateResult = {
  required: boolean;
  allowed: boolean;
  status: "NOT_REQUIRED" | "MISSING" | "PENDING" | "REJECTED" | "EXPIRED" | "APPROVED";
  approvedSubmissionId?: string;
};

export function getRequiredPrescriptionItems(items: PrescriptionCartItem[]) {
  return items.filter((item) => item.prescriptionRequired);
}

export function coversPrescriptionItems(
  submission: Pick<PrescriptionSubmissionSnapshot, "items">,
  cartItems: PrescriptionCartItem[],
) {
  const requiredItems = getRequiredPrescriptionItems(cartItems);
  if (!requiredItems.length) return true;

  const quantities = new Map(submission.items.map((item) => [item.productId, item.quantity]));

  return requiredItems.every((item) => (quantities.get(item.productId) ?? 0) >= item.quantity);
}

export function resolvePrescriptionGate(
  cartItems: PrescriptionCartItem[],
  submissions: PrescriptionSubmissionSnapshot[],
  now = new Date(),
): PrescriptionGateResult {
  const requiredItems = getRequiredPrescriptionItems(cartItems);
  if (!requiredItems.length) {
    return {
      required: false,
      allowed: true,
      status: "NOT_REQUIRED",
    };
  }

  const coveringApproved = submissions.find(
    (submission) =>
      submission.status === "APPROVED" &&
      (!submission.expiresAt || submission.expiresAt >= now) &&
      coversPrescriptionItems(submission, requiredItems),
  );

  if (coveringApproved) {
    return {
      required: true,
      allowed: true,
      status: "APPROVED",
      approvedSubmissionId: coveringApproved.id,
    };
  }

  const expiredApproved = submissions.find(
    (submission) =>
      submission.status === "APPROVED" &&
      Boolean(submission.expiresAt && submission.expiresAt < now) &&
      coversPrescriptionItems(submission, requiredItems),
  );

  if (expiredApproved) {
    return {
      required: true,
      allowed: false,
      status: "EXPIRED",
    };
  }

  if (submissions.some((submission) => submission.status === "PENDING" && coversPrescriptionItems(submission, requiredItems))) {
    return {
      required: true,
      allowed: false,
      status: "PENDING",
    };
  }

  if (submissions.some((submission) => submission.status === "REJECTED" && coversPrescriptionItems(submission, requiredItems))) {
    return {
      required: true,
      allowed: false,
      status: "REJECTED",
    };
  }

  return {
    required: true,
    allowed: false,
    status: "MISSING",
  };
}

export function isPrescriptionCheckoutAllowed(cartItems: PrescriptionCartItem[], submissions: PrescriptionSubmissionSnapshot[], now = new Date()) {
  return resolvePrescriptionGate(cartItems, submissions, now).allowed;
}
