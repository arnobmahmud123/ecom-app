import type { AppRole } from "@/lib/rbac";

export const bidTypes = ["INITIAL", "REBID", "SUPPLEMENT"] as const;
export const bidStatuses = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "REVISED"] as const;
export const bidInternalReviewStatuses = ["PENDING", "APPROVED", "CHANGES_REQUESTED", "REJECTED"] as const;
export const bidClientSubmissionStatuses = ["NOT_REQUIRED", "READY", "SUBMITTED", "APPROVED", "REJECTED"] as const;

export type BidType = (typeof bidTypes)[number];
export type BidStatus = (typeof bidStatuses)[number];
export type BidInternalReviewStatus = (typeof bidInternalReviewStatuses)[number];
export type BidClientSubmissionStatus = (typeof bidClientSubmissionStatuses)[number];

export type BidAccessContext = {
  roles: readonly string[];
  permissions: readonly string[];
  contractorId?: string | null;
};

export type BidFilters = {
  query?: string;
  types: BidType[];
  statuses: BidStatus[];
  internalReviewStatuses: BidInternalReviewStatus[];
  clientSubmissionStatuses: BidClientSubmissionStatus[];
  queue?: "pending-review" | "awaiting-client" | "changes" | "approved";
};

export function createEmptyBidFilters(): BidFilters {
  return {
    types: [],
    statuses: [],
    internalReviewStatuses: [],
    clientSubmissionStatuses: []
  };
}

export function isBidType(value: string): value is BidType {
  return bidTypes.includes(value as BidType);
}

export function isBidStatus(value: string): value is BidStatus {
  return bidStatuses.includes(value as BidStatus);
}

export function isBidInternalReviewStatus(value: string): value is BidInternalReviewStatus {
  return bidInternalReviewStatuses.includes(value as BidInternalReviewStatus);
}

export function isBidClientSubmissionStatus(value: string): value is BidClientSubmissionStatus {
  return bidClientSubmissionStatuses.includes(value as BidClientSubmissionStatus);
}

export function parseBidFilters(raw: Record<string, string | string[] | undefined>): BidFilters {
  const query = getSingle(raw.q)?.trim();
  const queueValue = getSingle(raw.queue)?.trim();

  return {
    query: query ? query : undefined,
    types: splitCsv(raw.type).filter(isBidType),
    statuses: splitCsv(raw.status).filter(isBidStatus),
    internalReviewStatuses: splitCsv(raw.internal).filter(isBidInternalReviewStatus),
    clientSubmissionStatuses: splitCsv(raw.client).filter(isBidClientSubmissionStatus),
    queue:
      queueValue === "pending-review" ||
      queueValue === "awaiting-client" ||
      queueValue === "changes" ||
      queueValue === "approved"
        ? queueValue
        : undefined
  };
}

export function serializeBidFilters(filters: BidFilters) {
  const params = new URLSearchParams();

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (filters.types.length > 0) {
    params.set("type", filters.types.join(","));
  }

  if (filters.statuses.length > 0) {
    params.set("status", filters.statuses.join(","));
  }

  if (filters.internalReviewStatuses.length > 0) {
    params.set("internal", filters.internalReviewStatuses.join(","));
  }

  if (filters.clientSubmissionStatuses.length > 0) {
    params.set("client", filters.clientSubmissionStatuses.join(","));
  }

  if (filters.queue) {
    params.set("queue", filters.queue);
  }

  const query = params.toString();
  return query ? `/bids?${query}` : "/bids";
}

export function toggleListFilter<T extends string>(values: readonly T[], value: T) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export function calculateBidLineTotal(quantity: number, unitPriceCents: number) {
  return quantity * unitPriceCents;
}

export function calculateBidAmountFromLineItems(
  items: readonly { quantity: number; unitPriceCents: number }[]
) {
  return items.reduce((sum, item) => sum + calculateBidLineTotal(item.quantity, item.unitPriceCents), 0);
}

export function getBidThresholdAmount(
  rules: readonly { ruleType: string; enabled?: boolean; config: Record<string, unknown> }[]
) {
  const rule = rules.find((item) => item.ruleType === "BID_THRESHOLD" && item.enabled !== false);
  const threshold = rule?.config.thresholdCents;

  return typeof threshold === "number" && Number.isFinite(threshold) ? threshold : null;
}

export function evaluateBidThreshold(amountCents: number, thresholdAmountCents: number | null) {
  if (thresholdAmountCents === null) {
    return {
      thresholdAmountCents: null,
      exceedsThreshold: false,
      requiresClientApproval: false
    };
  }

  return {
    thresholdAmountCents,
    exceedsThreshold: amountCents > thresholdAmountCents,
    requiresClientApproval: amountCents > thresholdAmountCents
  };
}

export function canViewBid(accessContext: BidAccessContext, contractorId: string) {
  if (!accessContext.roles.includes("CONTRACTOR")) {
    return true;
  }

  return accessContext.contractorId === contractorId;
}

export function canCreateBid(accessContext: BidAccessContext, contractorId?: string | null) {
  if (!accessContext.permissions.includes("bids.manage")) {
    return false;
  }

  if (!accessContext.roles.includes("CONTRACTOR")) {
    return true;
  }

  return Boolean(accessContext.contractorId && contractorId && accessContext.contractorId === contractorId);
}

export function canReviewBid(accessContext: BidAccessContext) {
  return hasAnyRole(accessContext.roles, ["OWNER", "CEO", "MD", "PROCESSOR"]);
}

export function canManageClientSubmission(accessContext: BidAccessContext) {
  return hasAnyRole(accessContext.roles, ["OWNER", "CEO", "MD", "PROCESSOR", "CLIENT_MCS"]);
}

export function getBidQueue(
  internalReviewStatus: BidInternalReviewStatus,
  clientSubmissionStatus: BidClientSubmissionStatus
) {
  if (internalReviewStatus === "PENDING") {
    return "pending-review" as const;
  }

  if (clientSubmissionStatus === "READY" || clientSubmissionStatus === "SUBMITTED") {
    return "awaiting-client" as const;
  }

  if (
    internalReviewStatus === "CHANGES_REQUESTED" ||
    internalReviewStatus === "REJECTED" ||
    clientSubmissionStatus === "REJECTED"
  ) {
    return "changes" as const;
  }

  return "approved" as const;
}

export function matchesBidQueue(
  queue: BidFilters["queue"],
  internalReviewStatus: BidInternalReviewStatus,
  clientSubmissionStatus: BidClientSubmissionStatus
) {
  if (!queue) {
    return true;
  }

  return getBidQueue(internalReviewStatus, clientSubmissionStatus) === queue;
}

function hasAnyRole(values: readonly string[], requiredRoles: readonly AppRole[]) {
  return requiredRoles.some((role) => values.includes(role));
}

function getSingle(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function splitCsv(value: string | string[] | undefined) {
  const raw = getSingle(value);

  if (!raw) {
    return [];
  }

  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
