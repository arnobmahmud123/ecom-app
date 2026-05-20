import {
  type WorkOrderPriority,
  type WorkOrderServiceType
} from "@/features/work-orders/domain";

export const contractorStatuses = [
  "PENDING_ONBOARDING",
  "ACTIVE",
  "SUSPENDED",
  "INACTIVE"
] as const;

export const contractorDocumentTypes = [
  "W9",
  "INSURANCE",
  "BACKGROUND_CHECK",
  "LICENSE",
  "OTHER"
] as const;

export const contractorDocumentStatuses = [
  "VALID",
  "EXPIRING",
  "EXPIRED",
  "MISSING"
] as const;

export type ContractorStatus = (typeof contractorStatuses)[number];
export type ContractorDocumentType = (typeof contractorDocumentTypes)[number];
export type ContractorDocumentStatus = (typeof contractorDocumentStatuses)[number];

export type ContractorCoverageAreaInput = {
  stateCode: string;
  county?: string | null;
  postalCode?: string | null;
};

export type ContractorServiceCategoryInput = {
  serviceType: WorkOrderServiceType;
  proficiency: number;
  isPrimary: boolean;
};

export type ContractorComplianceDocumentInput = {
  type: ContractorDocumentType;
  status: ContractorDocumentStatus;
  expiresAt?: string | null;
  verifiedAt?: string | null;
};

export type ContractorEligibilityReason = {
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
};

export type ContractorEligibilityInput = {
  status: ContractorStatus;
  score: number;
  ratingAverage: number;
  ratingCount: number;
  onTimeRate: number;
  qcPassRate: number;
  callbackRate: number;
  averageTurnaroundHours?: number | null;
  maxActiveAssignments: number;
  activeAssignments: number;
  acceptsRushOrders: boolean;
  acceptsOccupiedProperties: boolean;
  isPreferred: boolean;
  coverageAreas: ContractorCoverageAreaInput[];
  serviceCategories: ContractorServiceCategoryInput[];
  complianceDocuments: ContractorComplianceDocumentInput[];
};

export type ContractorAssignmentTarget = {
  serviceType: WorkOrderServiceType;
  priority: WorkOrderPriority;
  occupancyStatus: string;
  stateCode: string;
  postalCode: string;
};

export type ContractorEligibilityResult = {
  eligible: boolean;
  rankingScore: number;
  coverageMatched: boolean;
  serviceMatched: boolean;
  complianceStatus: "ready" | "warning" | "blocked";
  reasons: ContractorEligibilityReason[];
};

export type ComplianceSummary = {
  valid: number;
  expiring: number;
  expired: number;
  missing: number;
  health: "ready" | "warning" | "blocked";
};

export const requiredAssignmentDocumentTypes: readonly ContractorDocumentType[] = ["W9", "INSURANCE"];

export function isContractorStatus(value: string): value is ContractorStatus {
  return contractorStatuses.includes(value as ContractorStatus);
}

export function isContractorDocumentType(value: string): value is ContractorDocumentType {
  return contractorDocumentTypes.includes(value as ContractorDocumentType);
}

export function isContractorDocumentStatus(value: string): value is ContractorDocumentStatus {
  return contractorDocumentStatuses.includes(value as ContractorDocumentStatus);
}

export function summarizeComplianceDocuments(
  documents: ContractorComplianceDocumentInput[]
): ComplianceSummary {
  const summary = {
    valid: 0,
    expiring: 0,
    expired: 0,
    missing: 0
  };

  for (const document of documents) {
    if (document.status === "VALID") {
      summary.valid += 1;
      continue;
    }

    if (document.status === "EXPIRING") {
      summary.expiring += 1;
      continue;
    }

    if (document.status === "EXPIRED") {
      summary.expired += 1;
      continue;
    }

    summary.missing += 1;
  }

  return {
    ...summary,
    health:
      summary.expired > 0 || summary.missing > 0
        ? "blocked"
        : summary.expiring > 0
          ? "warning"
          : "ready"
  };
}

export function evaluateContractorEligibility(
  contractor: ContractorEligibilityInput,
  workOrder: ContractorAssignmentTarget
): ContractorEligibilityResult {
  const reasons: ContractorEligibilityReason[] = [];
  const coverageMatched = hasCoverageMatch(contractor.coverageAreas, workOrder.stateCode, workOrder.postalCode);
  const serviceMatch = contractor.serviceCategories.find(
    (category) => category.serviceType === workOrder.serviceType
  );
  const complianceSummary = summarizeComplianceDocuments(contractor.complianceDocuments);

  if (contractor.status !== "ACTIVE") {
    reasons.push({
      code: "status",
      severity: "error",
      message:
        contractor.status === "PENDING_ONBOARDING"
          ? "Contractor onboarding is not complete."
          : "Contractor is not active for dispatch."
    });
  }

  if (!coverageMatched) {
    reasons.push({
      code: "coverage",
      severity: "error",
      message: `Coverage does not include ${workOrder.stateCode} ${workOrder.postalCode}.`
    });
  }

  if (!serviceMatch) {
    reasons.push({
      code: "service_category",
      severity: "error",
      message: `Contractor is not approved for ${workOrder.serviceType.replaceAll("_", " ")}.`
    });
  }

  if ((workOrder.priority === "RUSH" || workOrder.priority === "EMERGENCY") && !contractor.acceptsRushOrders) {
    reasons.push({
      code: "rush_priority",
      severity: "error",
      message: "Contractor does not accept rush or emergency dispatches."
    });
  }

  if (workOrder.occupancyStatus === "OCCUPIED" && !contractor.acceptsOccupiedProperties) {
    reasons.push({
      code: "occupancy",
      severity: "error",
      message: "Contractor does not accept occupied-property work."
    });
  }

  if (contractor.activeAssignments >= contractor.maxActiveAssignments) {
    reasons.push({
      code: "capacity",
      severity: "error",
      message: `Contractor is at capacity (${contractor.activeAssignments}/${contractor.maxActiveAssignments}).`
    });
  }

  for (const documentType of requiredAssignmentDocumentTypes) {
    const document = contractor.complianceDocuments.find((item) => item.type === documentType);

    if (!document || document.status === "MISSING") {
      reasons.push({
        code: `document_${documentType.toLowerCase()}`,
        severity: "error",
        message: `${documentType.replaceAll("_", " ")} is missing.`
      });
      continue;
    }

    if (document.status === "EXPIRED") {
      reasons.push({
        code: `document_${documentType.toLowerCase()}`,
        severity: "error",
        message: `${documentType.replaceAll("_", " ")} is expired.`
      });
      continue;
    }

    if (document.status === "EXPIRING") {
      reasons.push({
        code: `document_${documentType.toLowerCase()}`,
        severity: "warning",
        message: `${documentType.replaceAll("_", " ")} is expiring soon.`
      });
    }
  }

  if (contractor.score < 80) {
    reasons.push({
      code: "score",
      severity: "warning",
      message: `Internal quality score is ${contractor.score}/100.`
    });
  }

  if (contractor.onTimeRate < 85) {
    reasons.push({
      code: "on_time_rate",
      severity: "warning",
      message: `On-time rate is ${contractor.onTimeRate}%.`
    });
  }

  if (contractor.qcPassRate < 85) {
    reasons.push({
      code: "qc_pass_rate",
      severity: "warning",
      message: `QC pass rate is ${contractor.qcPassRate}%.`
    });
  }

  if (contractor.callbackRate > 10) {
    reasons.push({
      code: "callback_rate",
      severity: "warning",
      message: `Callback rate is ${contractor.callbackRate}%.`
    });
  }

  if (contractor.averageTurnaroundHours && contractor.averageTurnaroundHours > 36) {
    reasons.push({
      code: "turnaround",
      severity: "warning",
      message: `Average turnaround is ${contractor.averageTurnaroundHours} hours.`
    });
  }

  if (contractor.ratingAverage < 4.2 && contractor.ratingCount >= 10) {
    reasons.push({
      code: "rating",
      severity: "warning",
      message: `Average vendor rating is ${contractor.ratingAverage.toFixed(1)} / 5.`
    });
  }

  if (contractor.isPreferred) {
    reasons.push({
      code: "preferred",
      severity: "info",
      message: "Client or operations marked this contractor as preferred."
    });
  }

  const rankingScore = calculateRankingScore(contractor, {
    serviceMatched: Boolean(serviceMatch),
    coverageMatched
  });

  return {
    eligible: !reasons.some((reason) => reason.severity === "error"),
    rankingScore,
    coverageMatched,
    serviceMatched: Boolean(serviceMatch),
    complianceStatus: complianceSummary.health,
    reasons: sortEligibilityReasons(reasons)
  };
}

function hasCoverageMatch(
  coverageAreas: ContractorCoverageAreaInput[],
  stateCode: string,
  postalCode: string
) {
  const stateMatches = coverageAreas.filter((area) => area.stateCode === stateCode);

  if (stateMatches.length === 0) {
    return false;
  }

  return stateMatches.some((area) => !area.postalCode || area.postalCode === postalCode);
}

function calculateRankingScore(
  contractor: ContractorEligibilityInput,
  match: { serviceMatched: boolean; coverageMatched: boolean }
) {
  const capacityHeadroom = Math.max(contractor.maxActiveAssignments - contractor.activeAssignments, 0);

  return Number(
    (
      contractor.score +
      contractor.ratingAverage * 10 +
      contractor.onTimeRate * 0.15 +
      contractor.qcPassRate * 0.15 -
      contractor.callbackRate * 1.5 +
      capacityHeadroom * 2 +
      (contractor.isPreferred ? 8 : 0) +
      (match.serviceMatched ? 6 : 0) +
      (match.coverageMatched ? 4 : 0) -
      (contractor.averageTurnaroundHours ?? 24) / 6
    ).toFixed(2)
  );
}

function sortEligibilityReasons(reasons: ContractorEligibilityReason[]) {
  return [...reasons].sort((left, right) => severityRank[left.severity] - severityRank[right.severity]);
}

const severityRank = {
  error: 0,
  warning: 1,
  info: 2
} as const;
