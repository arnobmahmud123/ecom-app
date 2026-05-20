import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import {
  canCreateBid,
  canManageClientSubmission,
  canReviewBid,
  canViewBid,
  createEmptyBidFilters,
  getBidQueue,
  getBidThresholdAmount,
  matchesBidQueue,
  type BidAccessContext,
  type BidClientSubmissionStatus,
  type BidFilters,
  type BidInternalReviewStatus,
  type BidStatus,
  type BidType
} from "@/features/bids/domain";
import type { WorkOrderStatus } from "@/features/work-orders/domain";
import { demoClients, demoContractors, demoUsers, demoWorkOrders } from "@/server/demo-data";
import { listAuditLogsForEntity, type AuditLogListItem } from "@/server/audit-logs";

const clientMap = new Map(demoClients.map((client) => [client.id, client]));
const contractorMap = new Map(demoContractors.map((contractor) => [contractor.id, contractor]));
const userMap = new Map(demoUsers.map((user) => [user.id, user]));

const bidListInclude = {
  workOrder: {
    select: {
      id: true,
      orderNumber: true,
      status: true,
      clientId: true,
      client: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  },
  contractor: {
    select: {
      id: true,
      companyName: true
    }
  },
  createdBy: {
    select: {
      id: true,
      name: true
    }
  },
  reviewedBy: {
    select: {
      id: true,
      name: true
    }
  },
  parentBid: {
    select: {
      id: true
    }
  },
  rebids: {
    select: {
      id: true
    }
  },
  lineItems: {
    select: {
      id: true
    },
    orderBy: {
      sortOrder: "asc"
    }
  }
} satisfies Prisma.BidInclude;

const bidDetailInclude = {
  workOrder: {
    select: {
      id: true,
      orderNumber: true,
      status: true,
      serviceType: true,
      priority: true,
      address1: true,
      city: true,
      stateCode: true,
      postalCode: true,
      currentContractorId: true,
      client: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  },
  contractor: {
    select: {
      id: true,
      companyName: true
    }
  },
  createdBy: {
    select: {
      id: true,
      name: true
    }
  },
  reviewedBy: {
    select: {
      id: true,
      name: true
    }
  },
  parentBid: {
    select: {
      id: true,
      type: true,
      status: true,
      amountCents: true
    }
  },
  rebids: {
    orderBy: {
      createdAt: "desc"
    },
    select: {
      id: true,
      type: true,
      status: true,
      amountCents: true,
      submittedAt: true,
      internalReviewStatus: true,
      clientSubmissionStatus: true
    }
  },
  lineItems: {
    orderBy: {
      sortOrder: "asc"
    },
    select: {
      id: true,
      lineCode: true,
      description: true,
      quantity: true,
      unitPriceCents: true,
      totalPriceCents: true,
      sortOrder: true
    }
  }
} satisfies Prisma.BidInclude;

type DatabaseListBidRecord = Prisma.BidGetPayload<{
  include: typeof bidListInclude;
}>;

type DatabaseDetailBidRecord = Prisma.BidGetPayload<{
  include: typeof bidDetailInclude;
}>;

export type BidListItem = {
  id: string;
  workOrderId: string;
  orderNumber: string;
  workOrderStatus: string;
  clientId: string;
  clientName: string;
  clientCode: string;
  contractorId: string;
  contractorName: string;
  parentBidId: string | null;
  type: BidType;
  status: BidStatus;
  internalReviewStatus: BidInternalReviewStatus;
  clientSubmissionStatus: BidClientSubmissionStatus;
  queue: ReturnType<typeof getBidQueue>;
  amountCents: number;
  thresholdAmountCents: number | null;
  requiresClientApproval: boolean;
  exceedsThreshold: boolean;
  clientReference: string | null;
  reason: string | null;
  lineItemCount: number;
  rebidCount: number;
  createdByName: string;
  reviewedByName: string | null;
  createdAt: string;
  submittedAt: string;
  reviewedAt: string | null;
  clientSubmittedAt: string | null;
  clientRespondedAt: string | null;
  latestActivityAt: string;
  latestActivitySummary: string;
  searchIndex: string;
};

export type BidDetail = BidListItem & {
  workOrder: {
    id: string;
    orderNumber: string;
    status: string;
    serviceType: string;
    priority: string;
    address: string;
  };
  lineItems: {
    id: string;
    lineCode: string;
    description: string;
    quantity: number;
    unitPriceCents: number;
    totalPriceCents: number;
    sortOrder: number;
  }[];
  parentBid: {
    id: string;
    type: BidType;
    status: BidStatus;
    amountCents: number;
  } | null;
  rebids: {
    id: string;
    type: BidType;
    status: BidStatus;
    amountCents: number;
    internalReviewStatus: BidInternalReviewStatus;
    clientSubmissionStatus: BidClientSubmissionStatus;
    submittedAt: string;
  }[];
  auditTrail: AuditLogListItem[];
  actions: {
    canReview: boolean;
    canManageClientSubmission: boolean;
    canCreateRebid: boolean;
  };
};

export type BidCreateOption = {
  workOrderId: string;
  orderNumber: string;
  workOrderStatus: string;
  clientName: string;
  contractorId: string;
  contractorName: string;
  thresholdAmountCents: number | null;
  bidCount: number;
};

export type BidCreationContext = BidCreateOption & {
  clientCode: string;
};

export type BidWorkflowContext = {
  id: string;
  workOrderId: string;
  orderNumber: string;
  workOrderStatus: WorkOrderStatus;
  contractorId: string;
  contractorName: string;
  type: BidType;
  status: BidStatus;
  parentBidId: string | null;
  internalReviewStatus: BidInternalReviewStatus;
  clientSubmissionStatus: BidClientSubmissionStatus;
  amountCents: number;
  thresholdAmountCents: number | null;
  requiresClientApproval: boolean;
  clientReference: string | null;
  reviewedById: string | null;
};

export async function listBidsForView(
  accessContext: BidAccessContext,
  rawFilters?: BidFilters
): Promise<{
  filters: BidFilters;
  rows: BidListItem[];
  summary: {
    total: number;
    pendingReview: number;
    awaitingClient: number;
    changesRequired: number;
    approved: number;
  };
}> {
  const filters = rawFilters ?? createEmptyBidFilters();

  if (isDemoModeEnabled()) {
    return listDemoBidsForView(accessContext, filters);
  }

  const [allRows, filteredRows] = await Promise.all([
    listDatabaseBids(accessContext),
    hasActiveFilters(filters) ? listDatabaseBids(accessContext, filters) : Promise.resolve<BidListItem[] | null>(null)
  ]);

  const rows = [...(filteredRows ?? allRows)].sort(compareBids);

  return {
    filters,
    rows,
    summary: summarizeBidRows(allRows)
  };
}

export async function getBidDetailForView(id: string, accessContext: BidAccessContext): Promise<BidDetail | null> {
  if (isDemoModeEnabled()) {
    for (const workOrder of demoWorkOrders) {
      const bid = workOrder.bids.find((item) => item.id === id);

      if (!bid || !canViewBid(accessContext, bid.contractorId)) {
        continue;
      }

      const base = buildDemoBidListItem(workOrder, bid);
      const auditTrail = await listAuditLogsForEntity("Bid", bid.id);
      const parentBid = bid.parentBidId ? findDemoBidById(bid.parentBidId) : null;

      return {
        ...base,
        workOrder: {
          id: workOrder.id,
          orderNumber: workOrder.orderNumber,
          status: workOrder.status,
          serviceType: workOrder.serviceType,
          priority: workOrder.priority,
          address: `${workOrder.address1}, ${workOrder.city}, ${workOrder.stateCode} ${workOrder.postalCode}`
        },
        lineItems: bid.lineItems.map((item, index) => ({
          ...item,
          sortOrder: index
        })),
        parentBid: parentBid
          ? {
              id: parentBid.id,
              type: parentBid.type,
              status: parentBid.status,
              amountCents: parentBid.amountCents
            }
          : null,
        rebids: workOrder.bids
          .filter((item) => item.parentBidId === bid.id)
          .map((item) => ({
            id: item.id,
            type: item.type,
            status: item.status,
            amountCents: item.amountCents,
            internalReviewStatus: item.internalReviewStatus,
            clientSubmissionStatus: item.clientSubmissionStatus,
            submittedAt: item.submittedAt
          })),
        auditTrail,
        actions: {
          canReview: canReviewBid(accessContext),
          canManageClientSubmission: canManageClientSubmission(accessContext),
          canCreateRebid:
            canCreateBid(accessContext, bid.contractorId) &&
            (bid.internalReviewStatus === "CHANGES_REQUESTED" ||
              bid.internalReviewStatus === "REJECTED" ||
              bid.clientSubmissionStatus === "REJECTED")
        }
      };
    }

    return null;
  }

  const bid = await prisma.bid.findUnique({
    where: { id },
    include: bidDetailInclude
  });

  if (!bid || !canViewBid(accessContext, bid.contractorId)) {
    return null;
  }

  const base = buildDatabaseBidListItem(bid);
  const auditTrail = await listAuditLogsForEntity("Bid", bid.id);

  return {
    ...base,
    workOrder: {
      id: bid.workOrder.id,
      orderNumber: bid.workOrder.orderNumber,
      status: bid.workOrder.status,
      serviceType: bid.workOrder.serviceType,
      priority: bid.workOrder.priority,
      address: `${bid.workOrder.address1}, ${bid.workOrder.city}, ${bid.workOrder.stateCode} ${bid.workOrder.postalCode}`
    },
    lineItems: bid.lineItems.map((item) => ({
      id: item.id,
      lineCode: item.lineCode,
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      totalPriceCents: item.totalPriceCents,
      sortOrder: item.sortOrder
    })),
    parentBid: bid.parentBid
      ? {
          id: bid.parentBid.id,
          type: bid.parentBid.type,
          status: bid.parentBid.status,
          amountCents: bid.parentBid.amountCents
        }
      : null,
    rebids: bid.rebids.map((item) => ({
      id: item.id,
      type: item.type,
      status: item.status,
      amountCents: item.amountCents,
      internalReviewStatus: item.internalReviewStatus,
      clientSubmissionStatus: item.clientSubmissionStatus,
      submittedAt: item.submittedAt.toISOString()
    })),
    auditTrail,
    actions: {
      canReview: canReviewBid(accessContext),
      canManageClientSubmission: canManageClientSubmission(accessContext),
      canCreateRebid:
        canCreateBid(accessContext, bid.contractorId) &&
        (bid.internalReviewStatus === "CHANGES_REQUESTED" ||
          bid.internalReviewStatus === "REJECTED" ||
          bid.clientSubmissionStatus === "REJECTED")
    }
  };
}

export async function getBidCreateOptions(accessContext: BidAccessContext): Promise<BidCreateOption[]> {
  if (isDemoModeEnabled()) {
    return demoWorkOrders
      .filter((workOrder) => Boolean(workOrder.currentContractorId))
      .filter((workOrder) =>
        accessContext.roles.includes("CONTRACTOR") && accessContext.contractorId
          ? workOrder.currentContractorId === accessContext.contractorId
          : true
      )
      .filter((workOrder) => !["CANCELLED", "COMPLETED"].includes(workOrder.status))
      .map((workOrder) => {
        const contractor = workOrder.currentContractorId ? contractorMap.get(workOrder.currentContractorId) : null;
        const client = clientMap.get(workOrder.clientId);
        const thresholdAmountCents = client ? getBidThresholdAmount(client.rules) : null;

        return {
          workOrderId: workOrder.id,
          orderNumber: workOrder.orderNumber,
          workOrderStatus: workOrder.status,
          clientName: client?.name ?? "Unknown client",
          contractorId: workOrder.currentContractorId ?? "",
          contractorName: contractor?.companyName ?? "Unassigned",
          thresholdAmountCents,
          bidCount: workOrder.bids.length
        };
      })
      .sort((left, right) => left.orderNumber.localeCompare(right.orderNumber));
  }

  const workOrders = await prisma.workOrder.findMany({
    where: {
      currentContractorId: accessContext.roles.includes("CONTRACTOR") && accessContext.contractorId
        ? accessContext.contractorId
        : {
            not: null
          },
      status: {
        notIn: ["COMPLETED", "CANCELLED"]
      }
    },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      currentContractorId: true,
      client: {
        select: {
          name: true,
          businessRules: {
            where: {
              enabled: true
            },
            select: {
              ruleType: true,
              enabled: true,
              config: true
            }
          }
        }
      },
      currentContractor: {
        select: {
          id: true,
          companyName: true
        }
      },
      _count: {
        select: {
          bids: true
        }
      }
    },
    orderBy: {
      orderNumber: "asc"
    }
  });

  return workOrders
    .filter((workOrder): workOrder is typeof workOrders[number] & { currentContractorId: string } => Boolean(workOrder.currentContractorId))
    .map((workOrder) => ({
      workOrderId: workOrder.id,
      orderNumber: workOrder.orderNumber,
      workOrderStatus: workOrder.status,
      clientName: workOrder.client.name,
      contractorId: workOrder.currentContractorId,
      contractorName: workOrder.currentContractor?.companyName ?? "Unassigned",
      thresholdAmountCents: getBidThresholdAmount(workOrder.client.businessRules),
      bidCount: workOrder._count.bids
    }));
}

export async function getBidCreationContext(
  workOrderId: string,
  accessContext: BidAccessContext
): Promise<BidCreationContext | null> {
  const options = await getBidCreateOptions(accessContext);
  const option = options.find((item) => item.workOrderId === workOrderId);

  if (!option) {
    return null;
  }

  if (isDemoModeEnabled()) {
    const workOrder = demoWorkOrders.find((item) => item.id === workOrderId);
    const client = workOrder ? clientMap.get(workOrder.clientId) : null;

    return client
      ? {
          ...option,
          clientCode: client.code
        }
      : null;
  }

  const workOrder = await prisma.workOrder.findUnique({
    where: { id: workOrderId },
    select: {
      client: {
        select: {
          code: true
        }
      }
    }
  });

  if (!workOrder) {
    return null;
  }

  return {
    ...option,
    clientCode: workOrder.client.code
  };
}

export async function getBidWorkflowContext(
  id: string,
  accessContext: BidAccessContext
): Promise<BidWorkflowContext | null> {
  if (isDemoModeEnabled()) {
    for (const workOrder of demoWorkOrders) {
      const bid = workOrder.bids.find((item) => item.id === id);

      if (!bid || !canViewBid(accessContext, bid.contractorId)) {
        continue;
      }

      return {
        id: bid.id,
        workOrderId: workOrder.id,
        orderNumber: workOrder.orderNumber,
        workOrderStatus: workOrder.status,
        contractorId: bid.contractorId,
        contractorName: contractorMap.get(bid.contractorId)?.companyName ?? "Unknown contractor",
        type: bid.type,
        status: bid.status,
        parentBidId: bid.parentBidId ?? null,
        internalReviewStatus: bid.internalReviewStatus,
        clientSubmissionStatus: bid.clientSubmissionStatus,
        amountCents: bid.amountCents,
        thresholdAmountCents: bid.thresholdAmountCents ?? null,
        requiresClientApproval: bid.requiresClientApproval,
        clientReference: bid.clientReference ?? null,
        reviewedById: bid.reviewedById ?? null
      };
    }

    return null;
  }

  const bid = await prisma.bid.findUnique({
    where: { id },
    select: {
      id: true,
      workOrderId: true,
      contractorId: true,
      type: true,
      status: true,
      parentBidId: true,
      internalReviewStatus: true,
      clientSubmissionStatus: true,
      amountCents: true,
      thresholdAmountCents: true,
      requiresClientApproval: true,
      clientReference: true,
      reviewedById: true,
      contractor: {
        select: {
          companyName: true
        }
      },
      workOrder: {
        select: {
          orderNumber: true,
          status: true
        }
      }
    }
  });

  if (!bid || !canViewBid(accessContext, bid.contractorId)) {
    return null;
  }

  return {
    id: bid.id,
    workOrderId: bid.workOrderId,
    orderNumber: bid.workOrder.orderNumber,
    workOrderStatus: bid.workOrder.status,
    contractorId: bid.contractorId,
    contractorName: bid.contractor.companyName,
    type: bid.type,
    status: bid.status,
    parentBidId: bid.parentBidId,
    internalReviewStatus: bid.internalReviewStatus,
    clientSubmissionStatus: bid.clientSubmissionStatus,
    amountCents: bid.amountCents,
    thresholdAmountCents: bid.thresholdAmountCents,
    requiresClientApproval: bid.requiresClientApproval,
    clientReference: bid.clientReference,
    reviewedById: bid.reviewedById
  };
}

function listDemoBidsForView(accessContext: BidAccessContext, filters: BidFilters) {
  const rows = demoWorkOrders
    .flatMap((workOrder) => workOrder.bids.map((bid) => buildDemoBidListItem(workOrder, bid)))
    .filter((row) => canViewBid(accessContext, row.contractorId));

  const filteredRows = rows.filter((row) => matchesBidFilters(row, filters));

  return {
    filters,
    rows: filteredRows.sort(compareBids),
    summary: summarizeBidRows(rows)
  };
}

async function listDatabaseBids(accessContext: BidAccessContext, filters?: BidFilters): Promise<BidListItem[]> {
  const records = await prisma.bid.findMany({
    where: buildDatabaseBidWhere(accessContext, filters),
    include: bidListInclude
  });

  return records.map((record) => buildDatabaseBidListItem(record));
}

function buildDemoBidListItem(
  workOrder: (typeof demoWorkOrders)[number],
  bid: (typeof demoWorkOrders)[number]["bids"][number]
): BidListItem {
  const client = clientMap.get(workOrder.clientId);
  const contractor = contractorMap.get(bid.contractorId);
  const parentBidId = bid.parentBidId ?? null;
  const queue = getBidQueue(bid.internalReviewStatus, bid.clientSubmissionStatus);
  const latestActivity = getLatestBidActivity(bid);

  return {
    id: bid.id,
    workOrderId: workOrder.id,
    orderNumber: workOrder.orderNumber,
    workOrderStatus: workOrder.status,
    clientId: workOrder.clientId,
    clientName: client?.name ?? "Unknown client",
    clientCode: client?.code ?? "N/A",
    contractorId: bid.contractorId,
    contractorName: contractor?.companyName ?? "Unknown contractor",
    parentBidId,
    type: bid.type,
    status: bid.status,
    internalReviewStatus: bid.internalReviewStatus,
    clientSubmissionStatus: bid.clientSubmissionStatus,
    queue,
    amountCents: bid.amountCents,
    thresholdAmountCents: bid.thresholdAmountCents ?? null,
    requiresClientApproval: bid.requiresClientApproval,
    exceedsThreshold: Boolean(
      bid.thresholdAmountCents !== undefined && bid.amountCents > bid.thresholdAmountCents
    ),
    clientReference: bid.clientReference ?? null,
    reason: bid.reason ?? null,
    lineItemCount: bid.lineItems.length,
    rebidCount: workOrder.bids.filter((item) => item.parentBidId === bid.id).length,
    createdByName: bid.createdById ? userMap.get(bid.createdById)?.name ?? "Unknown user" : "System",
    reviewedByName: bid.reviewedById ? userMap.get(bid.reviewedById)?.name ?? "Unknown user" : null,
    createdAt: bid.createdAt,
    submittedAt: bid.submittedAt,
    reviewedAt: bid.reviewedAt ?? null,
    clientSubmittedAt: bid.clientSubmittedAt ?? null,
    clientRespondedAt: bid.clientRespondedAt ?? null,
    latestActivityAt: latestActivity.at,
    latestActivitySummary: latestActivity.summary,
    searchIndex: [
      bid.id,
      workOrder.orderNumber,
      client?.name,
      client?.code,
      contractor?.companyName,
      bid.reason,
      ...bid.lineItems.map((item) => `${item.lineCode} ${item.description}`)
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
  };
}

function buildDatabaseBidListItem(record: DatabaseListBidRecord | DatabaseDetailBidRecord): BidListItem {
  const queue = getBidQueue(record.internalReviewStatus, record.clientSubmissionStatus);
  const latestActivity = getLatestBidActivity({
    createdAt: record.createdAt.toISOString(),
    submittedAt: record.submittedAt.toISOString(),
    reviewedAt: record.reviewedAt?.toISOString(),
    clientSubmittedAt: record.clientSubmittedAt?.toISOString(),
    clientRespondedAt: record.clientRespondedAt?.toISOString(),
    internalReviewStatus: record.internalReviewStatus,
    clientSubmissionStatus: record.clientSubmissionStatus
  });

  return {
    id: record.id,
    workOrderId: record.workOrderId,
    orderNumber: record.workOrder.orderNumber,
    workOrderStatus: record.workOrder.status,
    clientId: record.workOrder.clientId,
    clientName: record.workOrder.client.name,
    clientCode: record.workOrder.client.code,
    contractorId: record.contractorId,
    contractorName: record.contractor.companyName,
    parentBidId: record.parentBidId ?? null,
    type: record.type,
    status: record.status,
    internalReviewStatus: record.internalReviewStatus,
    clientSubmissionStatus: record.clientSubmissionStatus,
    queue,
    amountCents: record.amountCents,
    thresholdAmountCents: record.thresholdAmountCents,
    requiresClientApproval: record.requiresClientApproval,
    exceedsThreshold: Boolean(
      record.thresholdAmountCents !== null && record.amountCents > record.thresholdAmountCents
    ),
    clientReference: record.clientReference,
    reason: record.reason,
    lineItemCount: record.lineItems.length,
    rebidCount: record.rebids.length,
    createdByName: record.createdBy?.name ?? "System",
    reviewedByName: record.reviewedBy?.name ?? null,
    createdAt: record.createdAt.toISOString(),
    submittedAt: record.submittedAt.toISOString(),
    reviewedAt: record.reviewedAt?.toISOString() ?? null,
    clientSubmittedAt: record.clientSubmittedAt?.toISOString() ?? null,
    clientRespondedAt: record.clientRespondedAt?.toISOString() ?? null,
    latestActivityAt: latestActivity.at,
    latestActivitySummary: latestActivity.summary,
    searchIndex: [
      record.id,
      record.workOrder.orderNumber,
      record.workOrder.client.name,
      record.workOrder.client.code,
      record.contractor.companyName,
      record.reason
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
  };
}

function buildDatabaseBidWhere(accessContext: BidAccessContext, filters?: BidFilters): Prisma.BidWhereInput {
  const where: Prisma.BidWhereInput = {};
  const conditions: Prisma.BidWhereInput[] = [];

  if (accessContext.roles.includes("CONTRACTOR") && accessContext.contractorId) {
    conditions.push({
      contractorId: accessContext.contractorId
    });
  }

  if (!filters || !hasActiveFilters(filters)) {
    return conditions.length > 0 ? { AND: conditions } : where;
  }

  if (filters.query) {
    conditions.push({
      OR: [
        { id: { contains: filters.query, mode: "insensitive" } },
        { reason: { contains: filters.query, mode: "insensitive" } },
        { workOrder: { is: { orderNumber: { contains: filters.query, mode: "insensitive" } } } },
        { workOrder: { is: { client: { is: { name: { contains: filters.query, mode: "insensitive" } } } } } },
        { workOrder: { is: { client: { is: { code: { contains: filters.query, mode: "insensitive" } } } } } },
        { contractor: { is: { companyName: { contains: filters.query, mode: "insensitive" } } } }
      ]
    });
  }

  if (filters.types.length > 0) {
    conditions.push({
      type: {
        in: filters.types
      }
    });
  }

  if (filters.statuses.length > 0) {
    conditions.push({
      status: {
        in: filters.statuses
      }
    });
  }

  if (filters.internalReviewStatuses.length > 0) {
    conditions.push({
      internalReviewStatus: {
        in: filters.internalReviewStatuses
      }
    });
  }

  if (filters.clientSubmissionStatuses.length > 0) {
    conditions.push({
      clientSubmissionStatus: {
        in: filters.clientSubmissionStatuses
      }
    });
  }

  if (filters.queue === "pending-review") {
    conditions.push({
      internalReviewStatus: "PENDING"
    });
  }

  if (filters.queue === "awaiting-client") {
    conditions.push({
      clientSubmissionStatus: {
        in: ["READY", "SUBMITTED"]
      }
    });
  }

  if (filters.queue === "changes") {
    conditions.push({
      OR: [
        {
          internalReviewStatus: {
            in: ["CHANGES_REQUESTED", "REJECTED"]
          }
        },
        {
          clientSubmissionStatus: "REJECTED"
        }
      ]
    });
  }

  if (filters.queue === "approved") {
    conditions.push({
      internalReviewStatus: "APPROVED"
    });
    conditions.push({
      clientSubmissionStatus: {
        in: ["NOT_REQUIRED", "APPROVED"]
      }
    });
  }

  return conditions.length > 0 ? { AND: conditions } : where;
}

function summarizeBidRows(rows: BidListItem[]) {
  return {
    total: rows.length,
    pendingReview: rows.filter((row) => row.queue === "pending-review").length,
    awaitingClient: rows.filter((row) => row.queue === "awaiting-client").length,
    changesRequired: rows.filter((row) => row.queue === "changes").length,
    approved: rows.filter((row) => row.queue === "approved").length
  };
}

function matchesBidFilters(row: BidListItem, filters: BidFilters) {
  if (filters.query && !row.searchIndex.includes(filters.query.toLowerCase())) {
    return false;
  }

  if (filters.types.length > 0 && !filters.types.includes(row.type)) {
    return false;
  }

  if (filters.statuses.length > 0 && !filters.statuses.includes(row.status)) {
    return false;
  }

  if (filters.internalReviewStatuses.length > 0 && !filters.internalReviewStatuses.includes(row.internalReviewStatus)) {
    return false;
  }

  if (filters.clientSubmissionStatuses.length > 0 && !filters.clientSubmissionStatuses.includes(row.clientSubmissionStatus)) {
    return false;
  }

  if (!matchesBidQueue(filters.queue, row.internalReviewStatus, row.clientSubmissionStatus)) {
    return false;
  }

  return true;
}

function hasActiveFilters(filters: BidFilters) {
  return Boolean(
    filters.query ||
      filters.queue ||
      filters.types.length > 0 ||
      filters.statuses.length > 0 ||
      filters.internalReviewStatuses.length > 0 ||
      filters.clientSubmissionStatuses.length > 0
  );
}

function compareBids(left: BidListItem, right: BidListItem) {
  return right.latestActivityAt.localeCompare(left.latestActivityAt);
}

function getLatestBidActivity(input: {
  createdAt: string;
  submittedAt: string;
  reviewedAt?: string | null;
  clientSubmittedAt?: string | null;
  clientRespondedAt?: string | null;
  internalReviewStatus: BidInternalReviewStatus;
  clientSubmissionStatus: BidClientSubmissionStatus;
}) {
  if (input.clientRespondedAt) {
    return {
      at: input.clientRespondedAt,
      summary:
        input.clientSubmissionStatus === "APPROVED"
          ? "Client approved"
          : "Client rejected"
    };
  }

  if (input.clientSubmittedAt) {
    return {
      at: input.clientSubmittedAt,
      summary: "Submitted to client"
    };
  }

  if (input.reviewedAt) {
    return {
      at: input.reviewedAt,
      summary:
        input.internalReviewStatus === "APPROVED"
          ? "Internally approved"
          : input.internalReviewStatus === "CHANGES_REQUESTED"
            ? "Changes requested"
            : "Internally rejected"
    };
  }

  return {
    at: input.submittedAt || input.createdAt,
    summary: "Submitted for internal review"
  };
}

function findDemoBidById(id: string) {
  for (const workOrder of demoWorkOrders) {
    const bid = workOrder.bids.find((item) => item.id === id);

    if (bid) {
      return bid;
    }
  }

  return null;
}
