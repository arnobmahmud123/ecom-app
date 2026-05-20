import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import {
  evaluateContractorEligibility,
  requiredAssignmentDocumentTypes,
  summarizeComplianceDocuments,
  type ComplianceSummary,
  type ContractorAssignmentTarget,
  type ContractorComplianceDocumentInput,
  type ContractorCoverageAreaInput,
  type ContractorEligibilityInput,
  type ContractorEligibilityReason,
  type ContractorEligibilityResult,
  type ContractorServiceCategoryInput
} from "@/features/contractors/domain";
import {
  isOpenWorkOrder,
  type WorkOrderPriority,
  type WorkOrderServiceType,
  type WorkOrderStatus
} from "@/features/work-orders/domain";
import { demoClients, demoContractors, demoWorkOrders } from "@/server/demo-data";

const clientMap = new Map(demoClients.map((client) => [client.id, client]));

const contractorListInclude = {
  coverageAreas: true,
  serviceCategories: {
    orderBy: [{ isPrimary: "desc" }, { serviceType: "asc" }]
  },
  complianceDocuments: {
    orderBy: {
      type: "asc"
    }
  },
  currentWorkOrders: {
    select: {
      id: true,
      status: true
    }
  }
} satisfies Prisma.ContractorInclude;

const contractorDetailInclude = {
  coverageAreas: true,
  serviceCategories: {
    orderBy: [{ isPrimary: "desc" }, { serviceType: "asc" }]
  },
  complianceDocuments: {
    orderBy: [{ status: "asc" }, { type: "asc" }]
  },
  currentWorkOrders: {
    select: {
      id: true,
      orderNumber: true,
      clientId: true,
      client: {
        select: {
          name: true
        }
      },
      serviceType: true,
      priority: true,
      status: true,
      city: true,
      stateCode: true,
      contractorDueDate: true
    },
    orderBy: {
      updatedAt: "desc"
    }
  }
} satisfies Prisma.ContractorInclude;

const assignmentWorkOrderSelect = {
  id: true,
  orderNumber: true,
  serviceType: true,
  priority: true,
  occupancyStatus: true,
  stateCode: true,
  postalCode: true,
  currentContractorId: true
} satisfies Prisma.WorkOrderSelect;

type DatabaseContractorListRecord = Prisma.ContractorGetPayload<{
  include: typeof contractorListInclude;
}>;

type DatabaseContractorDetailRecord = Prisma.ContractorGetPayload<{
  include: typeof contractorDetailInclude;
}>;

type DatabaseAssignmentWorkOrderRecord = Prisma.WorkOrderGetPayload<{
  select: typeof assignmentWorkOrderSelect;
}>;

export type ContractorListItem = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string | null;
  status: string;
  city: string | null;
  stateCode: string | null;
  postalCode: string | null;
  score: number;
  ratingAverage: number;
  ratingCount: number;
  onTimeRate: number;
  qcPassRate: number;
  callbackRate: number;
  averageTurnaroundHours: number | null;
  maxActiveAssignments: number;
  activeAssignments: number;
  acceptsRushOrders: boolean;
  acceptsOccupiedProperties: boolean;
  isPreferred: boolean;
  coverageAreas: ContractorCoverageAreaInput[];
  serviceCategories: ContractorServiceCategoryInput[];
  complianceDocuments: ContractorComplianceDocumentInput[];
  complianceSummary: ComplianceSummary;
  dispatchReady: boolean;
  dispatchReadinessReasons: ContractorEligibilityReason[];
};

export type ContractorDetailWorkOrder = {
  id: string;
  orderNumber: string;
  clientName: string;
  serviceType: WorkOrderServiceType;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  city: string;
  stateCode: string;
  contractorDueDate: string | null;
};

export type ContractorDetail = ContractorListItem & {
  complianceDocuments: (ContractorComplianceDocumentInput & {
    id: string;
    fileName: string;
    fileKey: string;
    notes?: string | null;
  })[];
  workOrders: ContractorDetailWorkOrder[];
};

export type AssignmentCandidate = ContractorListItem & {
  eligibility: ContractorEligibilityResult;
};

export type AssignmentCandidatesResult = {
  workOrderId: string;
  orderNumber: string;
  candidates: AssignmentCandidate[];
};

export async function listContractorsForView(): Promise<ContractorListItem[]> {
  if (isDemoModeEnabled()) {
    return demoContractors
      .map((contractor) => buildDemoContractorListItem(contractor))
      .sort(compareContractors);
  }

  const contractors = await prisma.contractor.findMany({
    include: contractorListInclude,
    orderBy: [{ isPreferred: "desc" }, { score: "desc" }, { companyName: "asc" }]
  });

  return contractors.map((contractor) => buildDatabaseContractorListItem(contractor)).sort(compareContractors);
}

export async function getContractorDetailForView(id: string): Promise<ContractorDetail | null> {
  if (isDemoModeEnabled()) {
    const contractor = demoContractors.find((item) => item.id === id);

    if (!contractor) {
      return null;
    }

    return buildDemoContractorDetail(contractor);
  }

  const contractor = await prisma.contractor.findUnique({
    where: { id },
    include: contractorDetailInclude
  });

  if (!contractor) {
    return null;
  }

  return buildDatabaseContractorDetail(contractor);
}

export async function getAssignmentCandidatesForWorkOrder(
  workOrderId: string
): Promise<AssignmentCandidatesResult | null> {
  if (isDemoModeEnabled()) {
    const workOrder = demoWorkOrders.find((item) => item.id === workOrderId);

    if (!workOrder) {
      return null;
    }

    const target = toAssignmentTarget(workOrder);
    const candidates = demoContractors
      .filter(
        (contractor) =>
          contractor.coverageAreas.some((area) => area.stateCode === workOrder.stateCode) ||
          contractor.id === workOrder.currentContractorId
      )
      .map((contractor) => buildDemoAssignmentCandidate(contractor, target))
      .sort(compareAssignmentCandidates);

    return {
      workOrderId: workOrder.id,
      orderNumber: workOrder.orderNumber,
      candidates
    };
  }

  const workOrder = await prisma.workOrder.findUnique({
    where: { id: workOrderId },
    select: assignmentWorkOrderSelect
  });

  if (!workOrder) {
    return null;
  }

  const contractorWhere: Prisma.ContractorWhereInput = {
    OR: [
      {
        coverageAreas: {
          some: {
            stateCode: workOrder.stateCode
          }
        }
      },
      ...(workOrder.currentContractorId ? [{ id: workOrder.currentContractorId }] : [])
    ]
  };

  const contractors = await prisma.contractor.findMany({
    where: contractorWhere,
    include: contractorListInclude
  });

  const target = toAssignmentTarget(workOrder);
  const candidates = contractors
    .map((contractor) => buildDatabaseAssignmentCandidate(contractor, target))
    .sort(compareAssignmentCandidates);

  return {
    workOrderId: workOrder.id,
    orderNumber: workOrder.orderNumber,
    candidates
  };
}

export async function getContractorAssignmentEligibilityForWorkOrder(
  workOrderId: string,
  contractorId: string
): Promise<AssignmentCandidate | null> {
  if (isDemoModeEnabled()) {
    const workOrder = demoWorkOrders.find((item) => item.id === workOrderId);
    const contractor = demoContractors.find((item) => item.id === contractorId);

    if (!workOrder || !contractor) {
      return null;
    }

    return buildDemoAssignmentCandidate(contractor, toAssignmentTarget(workOrder));
  }

  const [workOrder, contractor] = await Promise.all([
    prisma.workOrder.findUnique({
      where: { id: workOrderId },
      select: assignmentWorkOrderSelect
    }),
    prisma.contractor.findUnique({
      where: { id: contractorId },
      include: contractorListInclude
    })
  ]);

  if (!workOrder || !contractor) {
    return null;
  }

  return buildDatabaseAssignmentCandidate(contractor, toAssignmentTarget(workOrder));
}

function buildDemoContractorListItem(contractor: (typeof demoContractors)[number]): ContractorListItem {
  const activeAssignments = countActiveAssignments(contractor.id);
  const serviceCategories = contractor.serviceCategories.map((item) => ({
    serviceType: item.serviceType,
    proficiency: item.proficiency,
    isPrimary: item.isPrimary
  }));
  const complianceDocuments = withMissingRequiredDocuments(
    contractor.complianceDocuments.map((document) => ({
      type: document.type,
      status: document.status,
      expiresAt: document.expiresAt ?? null,
      verifiedAt: document.verifiedAt ?? null
    }))
  );
  const complianceSummary = summarizeComplianceDocuments(complianceDocuments);
  const dispatchReadiness = getDispatchReadiness({
    status: contractor.status,
    activeAssignments,
    maxActiveAssignments: contractor.maxActiveAssignments,
    coverageAreas: contractor.coverageAreas,
    serviceCategories,
    complianceDocuments
  });

  return {
    id: contractor.id,
    companyName: contractor.companyName,
    contactName: contractor.contactName,
    email: contractor.email,
    phone: contractor.phone ?? null,
    status: contractor.status,
    city: contractor.city ?? null,
    stateCode: contractor.stateCode ?? null,
    postalCode: contractor.postalCode ?? null,
    score: contractor.score,
    ratingAverage: contractor.ratingAverage,
    ratingCount: contractor.ratingCount,
    onTimeRate: contractor.onTimeRate,
    qcPassRate: contractor.qcPassRate,
    callbackRate: contractor.callbackRate,
    averageTurnaroundHours: contractor.averageTurnaroundHours ?? null,
    maxActiveAssignments: contractor.maxActiveAssignments,
    activeAssignments,
    acceptsRushOrders: contractor.acceptsRushOrders,
    acceptsOccupiedProperties: contractor.acceptsOccupiedProperties,
    isPreferred: contractor.isPreferred,
    coverageAreas: contractor.coverageAreas.map((area) => ({
      stateCode: area.stateCode,
      county: area.county ?? null,
      postalCode: area.postalCode ?? null
    })),
    serviceCategories,
    complianceDocuments,
    complianceSummary,
    dispatchReady: dispatchReadiness.ready,
    dispatchReadinessReasons: dispatchReadiness.reasons
  };
}

function buildDemoContractorDetail(contractor: (typeof demoContractors)[number]): ContractorDetail {
  const base = buildDemoContractorListItem(contractor);
  const complianceDocuments = withMissingRequiredDocumentDetails(
    contractor.complianceDocuments.map((document) => ({
      id: document.id,
      type: document.type,
      status: document.status,
      fileName: document.fileName,
      fileKey: document.fileKey,
      expiresAt: document.expiresAt ?? null,
      verifiedAt: document.verifiedAt ?? null,
      notes: document.notes ?? null
    }))
  );

  return {
    ...base,
    complianceDocuments,
    workOrders: demoWorkOrders
      .filter((workOrder) => workOrder.currentContractorId === contractor.id)
      .map((workOrder) => ({
        id: workOrder.id,
        orderNumber: workOrder.orderNumber,
        clientName: clientMap.get(workOrder.clientId)?.name ?? "Unknown client",
        serviceType: workOrder.serviceType,
        priority: workOrder.priority,
        status: workOrder.status,
        city: workOrder.city,
        stateCode: workOrder.stateCode,
        contractorDueDate: workOrder.contractorDueDate ?? null
      }))
      .sort(compareContractorWorkOrders)
  };
}

function buildDemoAssignmentCandidate(
  contractor: (typeof demoContractors)[number],
  target: ContractorAssignmentTarget
): AssignmentCandidate {
  const base = buildDemoContractorListItem(contractor);

  return {
    ...base,
    eligibility: evaluateContractorEligibility(toEligibilityInput(base), target)
  };
}

function buildDatabaseContractorListItem(contractor: DatabaseContractorListRecord): ContractorListItem {
  const activeAssignments = contractor.currentWorkOrders.filter((workOrder) =>
    isOpenWorkOrder(workOrder.status as WorkOrderStatus)
  ).length;
  const serviceCategories = contractor.serviceCategories.map((item) => ({
    serviceType: item.serviceType as WorkOrderServiceType,
    proficiency: item.proficiency,
    isPrimary: item.isPrimary
  }));
  const complianceDocuments = withMissingRequiredDocuments(
    contractor.complianceDocuments.map((document) => ({
      type: document.type,
      status: document.status,
      expiresAt: document.expiresAt?.toISOString() ?? null,
      verifiedAt: document.verifiedAt?.toISOString() ?? null
    }))
  );
  const complianceSummary = summarizeComplianceDocuments(complianceDocuments);
  const dispatchReadiness = getDispatchReadiness({
    status: contractor.status,
    activeAssignments,
    maxActiveAssignments: contractor.maxActiveAssignments,
    coverageAreas: contractor.coverageAreas.map((area) => ({
      stateCode: area.stateCode,
      county: area.county,
      postalCode: area.postalCode
    })),
    serviceCategories,
    complianceDocuments
  });

  return {
    id: contractor.id,
    companyName: contractor.companyName,
    contactName: contractor.contactName,
    email: contractor.email,
    phone: contractor.phone,
    status: contractor.status,
    city: contractor.city,
    stateCode: contractor.stateCode,
    postalCode: contractor.postalCode,
    score: contractor.score,
    ratingAverage: contractor.ratingAverage,
    ratingCount: contractor.ratingCount,
    onTimeRate: contractor.onTimeRate,
    qcPassRate: contractor.qcPassRate,
    callbackRate: contractor.callbackRate,
    averageTurnaroundHours: contractor.averageTurnaroundHours,
    maxActiveAssignments: contractor.maxActiveAssignments,
    activeAssignments,
    acceptsRushOrders: contractor.acceptsRushOrders,
    acceptsOccupiedProperties: contractor.acceptsOccupiedProperties,
    isPreferred: contractor.isPreferred,
    coverageAreas: contractor.coverageAreas.map((area) => ({
      stateCode: area.stateCode,
      county: area.county,
      postalCode: area.postalCode
    })),
    serviceCategories,
    complianceDocuments,
    complianceSummary,
    dispatchReady: dispatchReadiness.ready,
    dispatchReadinessReasons: dispatchReadiness.reasons
  };
}

function buildDatabaseContractorDetail(contractor: DatabaseContractorDetailRecord): ContractorDetail {
  const base = buildDatabaseContractorListItem(contractor);
  const complianceDocuments = withMissingRequiredDocumentDetails(
    contractor.complianceDocuments.map((document) => ({
      id: document.id,
      type: document.type,
      status: document.status,
      fileName: document.fileName,
      fileKey: document.fileKey,
      expiresAt: document.expiresAt?.toISOString() ?? null,
      verifiedAt: document.verifiedAt?.toISOString() ?? null,
      notes: document.notes
    }))
  );

  return {
    ...base,
    complianceDocuments,
    workOrders: contractor.currentWorkOrders
      .map((workOrder) => ({
        id: workOrder.id,
        orderNumber: workOrder.orderNumber,
        clientName: workOrder.client.name,
        serviceType: workOrder.serviceType as WorkOrderServiceType,
        priority: workOrder.priority as WorkOrderPriority,
        status: workOrder.status as WorkOrderStatus,
        city: workOrder.city,
        stateCode: workOrder.stateCode,
        contractorDueDate: workOrder.contractorDueDate?.toISOString() ?? null
      }))
      .sort(compareContractorWorkOrders)
  };
}

function buildDatabaseAssignmentCandidate(
  contractor: DatabaseContractorListRecord,
  target: ContractorAssignmentTarget
): AssignmentCandidate {
  const base = buildDatabaseContractorListItem(contractor);

  return {
    ...base,
    eligibility: evaluateContractorEligibility(toEligibilityInput(base), target)
  };
}

function countActiveAssignments(contractorId: string) {
  return demoWorkOrders.filter(
    (workOrder) =>
      workOrder.currentContractorId === contractorId && isOpenWorkOrder(workOrder.status as WorkOrderStatus)
  ).length;
}

function toAssignmentTarget(
  workOrder:
    | (typeof demoWorkOrders)[number]
    | DatabaseAssignmentWorkOrderRecord
): ContractorAssignmentTarget {
  return {
    serviceType: workOrder.serviceType as WorkOrderServiceType,
    priority: workOrder.priority as WorkOrderPriority,
    occupancyStatus: workOrder.occupancyStatus,
    stateCode: workOrder.stateCode,
    postalCode: workOrder.postalCode
  };
}

function withMissingRequiredDocuments(documents: ContractorComplianceDocumentInput[]) {
  const next = [...documents];

  for (const documentType of requiredAssignmentDocumentTypes) {
    if (next.some((document) => document.type === documentType)) {
      continue;
    }

    next.push({
      type: documentType,
      status: "MISSING",
      expiresAt: null,
      verifiedAt: null
    });
  }

  return next;
}

function withMissingRequiredDocumentDetails<T extends ContractorComplianceDocumentInput & {
  id: string;
  fileName: string;
  fileKey: string;
  notes?: string | null;
}>(documents: T[]) {
  const next = [...documents];

  for (const documentType of requiredAssignmentDocumentTypes) {
    if (next.some((document) => document.type === documentType)) {
      continue;
    }

    next.push({
      id: `missing-${documentType.toLowerCase()}`,
      type: documentType,
      status: "MISSING",
      fileName: "No file on record",
      fileKey: "",
      expiresAt: null,
      verifiedAt: null,
      notes: "Required document has not been uploaded."
    } as T);
  }

  return next;
}

function getDispatchReadiness(input: {
  status: string;
  activeAssignments: number;
  maxActiveAssignments: number;
  coverageAreas: ContractorCoverageAreaInput[];
  serviceCategories: ContractorServiceCategoryInput[];
  complianceDocuments: ContractorComplianceDocumentInput[];
}) {
  const reasons: ContractorEligibilityReason[] = [];
  const complianceSummary = summarizeComplianceDocuments(withMissingRequiredDocuments(input.complianceDocuments));

  if (input.status !== "ACTIVE") {
    reasons.push({
      code: "status",
      severity: "error",
      message: "Contractor is not active for dispatch."
    });
  }

  if (input.coverageAreas.length === 0) {
    reasons.push({
      code: "coverage",
      severity: "error",
      message: "No coverage areas are configured."
    });
  }

  if (input.serviceCategories.length === 0) {
    reasons.push({
      code: "service_categories",
      severity: "error",
      message: "No approved service categories are configured."
    });
  }

  if (input.activeAssignments >= input.maxActiveAssignments) {
    reasons.push({
      code: "capacity",
      severity: "error",
      message: `Capacity is full (${input.activeAssignments}/${input.maxActiveAssignments}).`
    });
  }

  if (complianceSummary.health === "blocked") {
    reasons.push({
      code: "compliance",
      severity: "error",
      message: "Compliance is blocked by missing or expired required documents."
    });
  } else if (complianceSummary.health === "warning") {
    reasons.push({
      code: "compliance",
      severity: "warning",
      message: "Compliance has expiring required documents."
    });
  }

  return {
    ready: !reasons.some((reason) => reason.severity === "error"),
    reasons
  };
}

function toEligibilityInput(contractor: ContractorListItem): ContractorEligibilityInput {
  return {
    status: contractor.status as ContractorEligibilityInput["status"],
    score: contractor.score,
    ratingAverage: contractor.ratingAverage,
    ratingCount: contractor.ratingCount,
    onTimeRate: contractor.onTimeRate,
    qcPassRate: contractor.qcPassRate,
    callbackRate: contractor.callbackRate,
    averageTurnaroundHours: contractor.averageTurnaroundHours,
    maxActiveAssignments: contractor.maxActiveAssignments,
    activeAssignments: contractor.activeAssignments,
    acceptsRushOrders: contractor.acceptsRushOrders,
    acceptsOccupiedProperties: contractor.acceptsOccupiedProperties,
    isPreferred: contractor.isPreferred,
    coverageAreas: contractor.coverageAreas,
    serviceCategories: contractor.serviceCategories,
    complianceDocuments: contractor.complianceDocuments
  };
}

function compareContractors(left: ContractorListItem, right: ContractorListItem) {
  if (left.dispatchReady !== right.dispatchReady) {
    return left.dispatchReady ? -1 : 1;
  }

  if (left.isPreferred !== right.isPreferred) {
    return left.isPreferred ? -1 : 1;
  }

  if (left.score !== right.score) {
    return right.score - left.score;
  }

  return left.companyName.localeCompare(right.companyName);
}

function compareContractorWorkOrders(left: ContractorDetailWorkOrder, right: ContractorDetailWorkOrder) {
  const leftOpenRank = isOpenWorkOrder(left.status) ? 0 : 1;
  const rightOpenRank = isOpenWorkOrder(right.status) ? 0 : 1;

  if (leftOpenRank !== rightOpenRank) {
    return leftOpenRank - rightOpenRank;
  }

  return left.orderNumber.localeCompare(right.orderNumber);
}

function compareAssignmentCandidates(left: AssignmentCandidate, right: AssignmentCandidate) {
  if (left.eligibility.eligible !== right.eligibility.eligible) {
    return left.eligibility.eligible ? -1 : 1;
  }

  if (left.eligibility.rankingScore !== right.eligibility.rankingScore) {
    return right.eligibility.rankingScore - left.eligibility.rankingScore;
  }

  return left.companyName.localeCompare(right.companyName);
}
