import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import {
  demoAttachments,
  demoAuditLogs,
  demoBillingRecords,
  demoClients,
  demoContractors,
  demoPhotos,
  demoUsers,
  demoWorkOrders
} from "@/server/demo-data";
import {
  demoClientSyncLogs,
  demoInvoices,
  demoPropertyHistoryEvents,
  demoPropertyProfiles,
  demoWorkOrderDocuments,
  demoWorkOrderServices,
  demoWorkOrderTasks
} from "@/server/work-order-casefile-data";
import {
  createEmptyWorkOrderFilters,
  getAvailableTransitions,
  isAttentionWorkOrder,
  isOpenWorkOrder,
  serializeWorkOrderFilters,
  type WorkOrderAccessContext,
  type WorkOrderAttachmentCategory,
  type WorkOrderBidStatus,
  type WorkOrderFilters,
  type WorkOrderInvoiceStatus,
  type WorkOrderListSortField,
  type WorkOrderNoteVisibility,
  type WorkOrderPriority,
  type WorkOrderServiceType,
  type WorkOrderSortDirection,
  type WorkOrderStatus
} from "@/features/work-orders/domain";
import { defaultWorkOrderQueueColumns, demoWorkOrderSavedViews } from "@/server/work-order-queue-data";

const clientMap = new Map(demoClients.map((client) => [client.id, client]));
const contractorMap = new Map(demoContractors.map((contractor) => [contractor.id, contractor]));
const userMap = new Map(demoUsers.map((user) => [user.id, user]));
const propertyProfileMap = new Map(demoPropertyProfiles.map((profile) => [profile.propertyReference, profile]));

type DueState = "overdue" | "today" | "upcoming" | "none";

const workOrderListSelect = {
  id: true,
  orderNumber: true,
  externalRef: true,
  propertyReference: true,
  clientId: true,
  coordinatorId: true,
  address1: true,
  city: true,
  stateCode: true,
  postalCode: true,
  propertyType: true,
  occupancyStatus: true,
  serviceType: true,
  priority: true,
  status: true,
  clientDueDate: true,
  contractorDueDate: true,
  approvedAmountCents: true,
  instructions: true,
  currentContractorId: true,
  updatedAt: true,
  client: {
    select: {
      id: true,
      name: true,
      code: true
    }
  },
  coordinator: {
    select: {
      id: true,
      name: true
    }
  },
  currentContractor: {
    select: {
      id: true,
      companyName: true,
      score: true
    }
  },
  statusHistory: {
    orderBy: {
      createdAt: "desc"
    },
    take: 1,
    select: {
      createdAt: true,
      reason: true
    }
  },
  bids: {
    orderBy: {
      createdAt: "desc"
    },
    take: 3,
    select: {
      createdAt: true,
      status: true,
      clientSubmissionStatus: true
    }
  },
  invoices: {
    orderBy: {
      createdAt: "desc"
    },
    take: 1,
    select: {
      status: true,
      createdAt: true
    }
  },
  billingRecords: {
    orderBy: {
      createdAt: "desc"
    },
    take: 1,
    select: {
      status: true,
      createdAt: true
    }
  },
  _count: {
    select: {
      notes: true,
      attachments: true,
      photos: true,
      assignments: true,
      statusHistory: true
    }
  }
} satisfies Prisma.WorkOrderSelect;

const workOrderDetailInclude = {
  client: {
    select: {
      id: true,
      name: true,
      code: true,
      slug: true,
      status: true,
      requiresQc: true,
      defaultDueDays: true
    }
  },
  processor: {
    select: {
      id: true,
      name: true
    }
  },
  coordinator: {
    select: {
      id: true,
      name: true
    }
  },
  currentContractor: {
    select: {
      id: true,
      companyName: true,
      contactName: true,
      email: true,
      phone: true,
      score: true,
      status: true,
      city: true,
      stateCode: true,
      postalCode: true,
      isPreferred: true
    }
  },
  notes: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      author: {
        select: {
          id: true,
          name: true
        }
      },
      attachments: {
        orderBy: {
          createdAt: "desc"
        },
        include: {
          uploadedBy: {
            select: {
              id: true,
              name: true
            }
          }
        }
      },
      parent: {
        select: {
          id: true
        }
      }
    }
  },
  attachments: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      uploadedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  photos: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      uploadedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  services: {
    orderBy: {
      sortOrder: "asc"
    },
    include: {
      photoRequirements: {
        orderBy: {
          sortOrder: "asc"
        }
      }
    }
  },
  tasks: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true
        }
      },
      assignedTo: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  documents: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      uploadedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  bids: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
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
      lineItems: {
        orderBy: {
          sortOrder: "asc"
        }
      }
    }
  },
  qcReviews: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      reviewer: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  clientSyncLogs: {
    orderBy: {
      attemptedAt: "desc"
    },
    include: {
      initiatedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  propertyHistoryEvents: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      contractor: {
        select: {
          id: true,
          companyName: true
        }
      }
    }
  },
  invoices: {
    orderBy: {
      createdAt: "desc"
    }
  },
  billingRecords: {
    orderBy: {
      createdAt: "desc"
    }
  },
  auditLogs: {
    orderBy: {
      createdAt: "desc"
    },
    include: {
      actor: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  assignments: {
    orderBy: {
      sequence: "desc"
    },
    include: {
      contractor: {
        select: {
          id: true,
          companyName: true
        }
      },
      assignedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  statusHistory: {
    orderBy: {
      createdAt: "asc"
    },
    include: {
      changedBy: {
        select: {
          id: true,
          name: true
        }
      }
    }
  },
  _count: {
    select: {
      notes: true,
      attachments: true,
      photos: true,
      assignments: true,
      statusHistory: true,
      services: true,
      tasks: true,
      documents: true,
      clientSyncLogs: true
    }
  }
} satisfies Prisma.WorkOrderInclude;

type DatabaseListWorkOrderRecord = Prisma.WorkOrderGetPayload<{
  select: typeof workOrderListSelect;
}>;

type DatabaseDetailWorkOrderRecord = Prisma.WorkOrderGetPayload<{
  include: typeof workOrderDetailInclude;
}>;

type WorkOrderListClient = {
  id: string;
  name: string;
  code: string;
};

type WorkOrderListContractor = {
  id: string;
  companyName: string;
  score: number | null;
};

type WorkOrderDetailClient = WorkOrderListClient & {
  slug?: string;
  status?: string;
  requiresQc?: boolean;
  defaultDueDays?: number;
};

type WorkOrderDetailContractor = WorkOrderListContractor & {
  contactName?: string;
  email?: string;
  phone?: string | null;
  status?: string;
  city?: string | null;
  stateCode?: string | null;
  postalCode?: string | null;
  isPreferred?: boolean;
};

export type WorkOrderListItem = {
  id: string;
  orderNumber: string;
  externalRef: string | null;
  propertyReference: string | null;
  clientId: string;
  coordinatorId: string | null;
  address1: string;
  city: string;
  stateCode: string;
  postalCode: string;
  propertyType: string;
  occupancyStatus: string;
  serviceType: WorkOrderServiceType;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  clientDueDate: string | null;
  contractorDueDate: string | null;
  approvedAmountCents: number | null;
  instructions: string | null;
  currentContractorId: string | null;
  clientName: string;
  clientCode: string;
  contractorName: string;
  contractorScore: number | null;
  coordinatorName: string;
  photoCount: number;
  attachmentCount: number;
  noteCount: number;
  assignmentCount: number;
  historyCount: number;
  dueDate: string | null;
  dueState: DueState;
  isOpen: boolean;
  needsAttention: boolean;
  bidStatus: WorkOrderBidStatus;
  invoiceStatus: WorkOrderInvoiceStatus;
  updatedAt: string;
  lastActivityAt: string | null;
  lastActivitySummary: string;
  searchIndex: string;
};

export type WorkOrderTimelineEvent = {
  id: string;
  fromStatus: WorkOrderStatus | null;
  toStatus: WorkOrderStatus;
  reason?: string | null;
  createdAt: string;
  actorName?: string;
};

export type WorkOrderDetailNoteAttachment = {
  id: string;
  fileName: string;
  fileKey: string;
  fileType: string | null;
  fileSize: number | null;
  category: WorkOrderAttachmentCategory;
  createdAt: string;
  uploaderName: string;
};

export type WorkOrderDetailNote = {
  id: string;
  authorId: string;
  authorName: string;
  parentId: string | null;
  subject: string | null;
  kind: string;
  visibility: WorkOrderNoteVisibility;
  body: string;
  createdAt: string;
  attachments: WorkOrderDetailNoteAttachment[];
};

export type WorkOrderDetailAttachment = WorkOrderDetailNoteAttachment & {
  noteId: string | null;
};

export type WorkOrderDetailPhoto = {
  id: string;
  serviceId: string | null;
  category: string;
  stage: string | null;
  label: string | null;
  isLabeled: boolean;
  fileName: string;
  fileKey: string;
  caption?: string | null;
  takenAt: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  uploaderName: string;
};

export type WorkOrderDetailServiceMeasurement = {
  label: string;
  value: string;
  unit?: string;
};

export type WorkOrderDetailResultField = {
  label: string;
  value: string;
  tone?: string;
};

export type WorkOrderDetailServicePhotoRequirement = {
  id: string;
  stage: string;
  label: string;
  required: boolean;
  minCount: number;
  sortOrder: number;
};

export type WorkOrderDetailService = {
  id: string;
  serviceType: string;
  serviceName: string;
  instructions: string | null;
  measurements: WorkOrderDetailServiceMeasurement[];
  quantity: number | null;
  unit: string | null;
  notes: string | null;
  status: string;
  bidAmountCents: number | null;
  clientAmountCents: number | null;
  contractorAmountCents: number | null;
  completionState: string;
  officeResults: WorkOrderDetailResultField[];
  fieldResults: WorkOrderDetailResultField[];
  requiredPhotoChecklist: WorkOrderDetailServicePhotoRequirement[];
  sortOrder: number;
};

export type WorkOrderDetailTask = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueAt: string | null;
  completedAt: string | null;
  createdAt: string;
  createdByName: string;
  assignedToName: string | null;
};

export type WorkOrderDetailDocument = {
  id: string;
  serviceId: string | null;
  category: string;
  visibility: string;
  label: string | null;
  fileName: string;
  fileKey: string;
  fileType: string | null;
  fileSize: number | null;
  createdAt: string;
  uploaderName: string;
};

export type WorkOrderDetailBidItem = {
  id: string;
  lineCode: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
};

export type WorkOrderDetailBid = {
  id: string;
  contractorName: string;
  creatorName: string;
  reviewerName: string | null;
  parentBidId: string | null;
  type: string;
  status: string;
  internalReviewStatus: string;
  clientSubmissionStatus: string;
  amountCents: number;
  thresholdAmountCents: number | null;
  requiresClientApproval: boolean;
  reason: string | null;
  internalReviewNote: string | null;
  clientSubmissionNote: string | null;
  clientReference: string | null;
  createdAt: string;
  submittedAt: string;
  reviewedAt: string | null;
  clientSubmittedAt: string | null;
  lineItems: WorkOrderDetailBidItem[];
};

export type WorkOrderDetailQcReview = {
  id: string;
  reviewerName: string;
  status: string;
  score: number | null;
  summary: string | null;
  checklist: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type WorkOrderDetailClientSyncLog = {
  id: string;
  type: string;
  status: string;
  initiatedByName: string | null;
  requestSummary: Record<string, unknown> | null;
  responseSummary: Record<string, unknown> | null;
  exportReference: string | null;
  attemptedAt: string;
  completedAt: string | null;
  errorSummary: string | null;
};

export type WorkOrderDetailPropertyHistoryEvent = {
  id: string;
  referenceNumber: string | null;
  eventType: string;
  serviceType: string | null;
  status: string | null;
  contractorName: string | null;
  summary: string;
  note: string | null;
  createdAt: string;
};

export type WorkOrderDetailInvoice = {
  id: string;
  invoiceNumber: string | null;
  status: string;
  subtotalCents: number;
  feesCents: number;
  deductionAmountCents: number;
  totalCents: number;
  notes: string | null;
  submittedAt: string | null;
  dueAt: string | null;
  paidAt: string | null;
};

export type WorkOrderDetailPropertyProfile = {
  propertyReference: string;
  occupancyStatus: string;
  propertyType: string;
  parcelNumber: string;
  loanNumber: string;
  investorCode: string;
  yearBuilt: number;
  squareFeet: number;
  bedrooms: number;
  bathrooms: number;
  latitude: number;
  longitude: number;
  lockboxCode?: string;
  gateCode?: string;
  occupancyVerifiedAt?: string;
  utilityStatus: {
    electric: string;
    gas: string;
    water: string;
  };
  accessNotes: string;
  neighborhoodNotes: string;
};

export type WorkOrderActivityFeedItem = {
  id: string;
  type: "status" | "message" | "task" | "sync" | "audit";
  title: string;
  description: string;
  createdAt: string;
  actorName?: string | null;
  status?: string | null;
};

export type WorkOrderDetailAssignment = {
  id: string;
  contractorId: string;
  contractorName: string;
  assignedById: string;
  assignedByName: string;
  sequence: number;
  status: string;
  assignedAt: string;
  acceptedAt: string | null;
  dueAt: string | null;
  message: string | null;
  reason: string | null;
};

export type WorkOrderDetail = WorkOrderListItem & {
  client: WorkOrderDetailClient | null;
  contractor: WorkOrderDetailContractor | null;
  propertyReference: string | null;
  etaAt: string | null;
  processorName: string | null;
  coordinatorName: string | null;
  bidStatus: string;
  invoiceStatus: string;
  notes: WorkOrderDetailNote[];
  attachments: WorkOrderDetailAttachment[];
  photos: WorkOrderDetailPhoto[];
  services: WorkOrderDetailService[];
  tasks: WorkOrderDetailTask[];
  documents: WorkOrderDetailDocument[];
  bids: WorkOrderDetailBid[];
  qcReviews: WorkOrderDetailQcReview[];
  syncLogs: WorkOrderDetailClientSyncLog[];
  propertyHistory: WorkOrderDetailPropertyHistoryEvent[];
  invoices: WorkOrderDetailInvoice[];
  propertyProfile: WorkOrderDetailPropertyProfile | null;
  activityFeed: WorkOrderActivityFeedItem[];
  assignmentHistory: WorkOrderDetailAssignment[];
  timeline: WorkOrderTimelineEvent[];
  availableTransitions: ReturnType<typeof getAvailableTransitions>;
  moduleCounts: {
    notes: number;
    attachments: number;
    assignments: number;
    photos: number;
    services: number;
    tasks: number;
    documents: number;
    syncLogs: number;
  };
};

export type WorkOrderTaskAssigneeOption = {
  id: string;
  name: string;
  roles: string[];
};

export type WorkOrderSavedViewOption = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isShared: boolean;
  href: string;
  columns: string[];
};

export type WorkOrderListSummary = {
  total: number;
  open: number;
  unassigned: number;
  assigned: number;
  fieldComplete: number;
  officeApproved: number;
  sentToClient: number;
  closed: number;
  cancelled: number;
  overdue: number;
};

export type WorkOrderListPagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  sortBy: WorkOrderListSortField;
  sortDir: WorkOrderSortDirection;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  startItem: number;
  endItem: number;
};

export type WorkOrderListResult = {
  filters: WorkOrderFilters;
  activeColumns: string[];
  rows: WorkOrderListItem[];
  summary: WorkOrderListSummary;
  pagination: WorkOrderListPagination;
  savedViews: WorkOrderSavedViewOption[];
  facets: {
    clients: { id: string; name: string; count: number }[];
    contractors: { id: string; name: string; count: number }[];
    coordinators: { id: string; name: string; count: number }[];
    serviceTypes: { id: WorkOrderServiceType; label: string; count: number }[];
    cities: { id: string; label: string; count: number }[];
    states: { id: string; label: string; count: number }[];
  };
};

type InternalWorkOrderSavedView = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isShared: boolean;
  columns: string[];
  filters: Partial<WorkOrderFilters>;
};

export async function listWorkOrdersForView(
  rawFilters?: WorkOrderFilters,
  userId?: string | null
): Promise<WorkOrderListResult> {
  const requestedFilters = rawFilters ?? createEmptyWorkOrderFilters();
  const savedViews = await listWorkOrderSavedViewsForView(userId ?? null);
  const filters = resolveWorkOrderFilters(requestedFilters, savedViews);
  const activeColumns = getActiveColumns(filters, savedViews);

  if (isDemoModeEnabled()) {
    return listDemoWorkOrdersForView(filters, savedViews, activeColumns);
  }

  const [allRows, databaseFilteredRows] = await Promise.all([
    listDatabaseWorkOrders(),
    hasDatabaseScopedFilters(filters)
      ? listDatabaseWorkOrders(filters)
      : Promise.resolve<WorkOrderListItem[] | null>(null)
  ]);

  const filteredRows = [...(databaseFilteredRows ?? allRows)].filter((row) => matchesFilters(row, filters));
  const sortedRows = filteredRows.sort((left, right) => compareWorkOrders(left, right, filters.sortBy, filters.sortDir));
  const pagination = buildPagination(sortedRows.length, filters.page, filters.pageSize, filters.sortBy, filters.sortDir);
  const rows = sortedRows.slice(pagination.startItem > 0 ? pagination.startItem - 1 : 0, pagination.endItem);

  return {
    filters,
    activeColumns,
    rows,
    summary: buildWorkOrderListSummary(filteredRows),
    pagination,
    savedViews: savedViews.map((view) => ({
      id: view.id,
      name: view.name,
      description: view.description,
      isSystem: view.isSystem,
      isShared: view.isShared,
      columns: view.columns,
      href: buildSavedViewHref(view.id)
    })),
    facets: buildWorkOrderFacets(allRows)
  };
}

export async function getWorkOrderDetailForView(
  id: string,
  accessContext: WorkOrderAccessContext
): Promise<WorkOrderDetail | null> {
  if (isDemoModeEnabled()) {
    const workOrder = demoWorkOrders.find((item) => item.id === id);

    if (!workOrder) {
      return null;
    }

    if (isContractorAccess(accessContext) && accessContext.contractorId && workOrder.currentContractorId !== accessContext.contractorId) {
      return null;
    }

    return buildDemoWorkOrderDetail(workOrder, accessContext);
  }

  const workOrder = await prisma.workOrder.findUnique({
    where: { id },
    include: workOrderDetailInclude
  });

  if (!workOrder) {
    return null;
  }

  if (
    isContractorAccess(accessContext) &&
    accessContext.contractorId &&
    workOrder.currentContractorId !== accessContext.contractorId
  ) {
    return null;
  }

  const base = buildDatabaseWorkOrderListItem(workOrder);
  const visibleNotes = workOrder.notes.filter((note) => canViewNote(note.visibility, accessContext));
  const propertyHistoryRecords = workOrder.propertyReference
    ? await prisma.propertyHistoryEvent.findMany({
        where: {
          propertyReference: workOrder.propertyReference
        },
        orderBy: {
          createdAt: "desc"
        },
        include: {
          contractor: {
            select: {
              id: true,
              companyName: true
            }
          }
        }
      })
    : [];

  const notes = visibleNotes.map((note) => ({
    id: note.id,
    authorId: note.authorId,
    authorName: note.author.name,
    parentId: note.parentId,
    subject: note.subject,
    kind: note.kind,
    visibility: note.visibility,
    body: note.body,
    createdAt: note.createdAt.toISOString(),
    attachments: note.attachments.map((attachment) => ({
      id: attachment.id,
      fileName: attachment.fileName,
      fileKey: attachment.fileKey,
      fileType: attachment.fileType,
      fileSize: attachment.fileSize,
      category: attachment.category,
      createdAt: attachment.createdAt.toISOString(),
      uploaderName: attachment.uploadedBy.name
    }))
  }));

  const attachments = workOrder.attachments
    .filter((attachment) => {
      if (!isContractorAccess(accessContext)) {
        return true;
      }

      if (!attachment.noteId) {
        return true;
      }

      const parentNote = visibleNotes.find((note) => note.id === attachment.noteId);
      return Boolean(parentNote);
    })
    .map((attachment) => ({
      id: attachment.id,
      noteId: attachment.noteId,
      fileName: attachment.fileName,
      fileKey: attachment.fileKey,
      fileType: attachment.fileType,
      fileSize: attachment.fileSize,
      category: attachment.category,
      createdAt: attachment.createdAt.toISOString(),
      uploaderName: attachment.uploadedBy.name
    }));

  const assignmentHistory = workOrder.assignments.map((assignment) => ({
    id: assignment.id,
    contractorId: assignment.contractorId,
    contractorName: assignment.contractor.companyName,
    assignedById: assignment.assignedById,
    assignedByName: assignment.assignedBy.name,
    sequence: assignment.sequence,
    status: assignment.status,
    assignedAt: assignment.assignedAt.toISOString(),
    acceptedAt: assignment.acceptedAt?.toISOString() ?? null,
    dueAt: assignment.dueAt?.toISOString() ?? null,
    message: assignment.message,
    reason: assignment.reason
  }));

  const timeline = workOrder.statusHistory.map((event) => ({
    id: event.id,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    reason: event.reason,
    createdAt: event.createdAt.toISOString(),
    actorName: event.changedBy?.name
  }));

  const photos = workOrder.photos.map((photo) => ({
    id: photo.id,
    serviceId: photo.serviceId ?? null,
    category: photo.category,
    stage: photo.stage ?? null,
    label: photo.label ?? null,
    isLabeled: photo.isLabeled,
    fileName: photo.fileName,
    fileKey: photo.fileKey,
    caption: photo.caption,
    takenAt: photo.takenAt?.toISOString() ?? null,
    metadata: toRecord(photo.metadata),
    createdAt: photo.createdAt.toISOString(),
    uploaderName: photo.uploadedBy?.name ?? "Unknown uploader"
  }));

  const services = workOrder.services.map((service) => ({
    id: service.id,
    serviceType: service.serviceType,
    serviceName: service.serviceName,
    instructions: service.instructions ?? null,
    measurements: normalizeMeasurementList(service.measurements),
    quantity: service.quantity ?? null,
    unit: service.unit ?? null,
    notes: service.notes ?? null,
    status: service.status,
    bidAmountCents: service.bidAmountCents ?? null,
    clientAmountCents: service.clientAmountCents ?? null,
    contractorAmountCents: service.contractorAmountCents ?? null,
    completionState: service.completionState,
    officeResults: normalizeResultList(service.officeResults),
    fieldResults: normalizeResultList(service.fieldResults),
    requiredPhotoChecklist: service.photoRequirements.map((requirement) => ({
      id: requirement.id,
      stage: requirement.stage,
      label: requirement.label,
      required: requirement.required,
      minCount: requirement.minCount,
      sortOrder: requirement.sortOrder
    })),
    sortOrder: service.sortOrder
  }));

  const tasks = workOrder.tasks.map((task) => ({
    id: task.id,
    title: task.title,
    description: task.description ?? null,
    status: task.status,
    priority: task.priority,
    dueAt: task.dueAt?.toISOString() ?? null,
    completedAt: task.completedAt?.toISOString() ?? null,
    createdAt: task.createdAt.toISOString(),
    createdByName: task.createdBy.name,
    assignedToName: task.assignedTo?.name ?? null
  }));

  const documents = workOrder.documents.map((document) => ({
    id: document.id,
    serviceId: document.serviceId ?? null,
    category: document.category,
    visibility: document.visibility,
    label: document.label ?? null,
    fileName: document.fileName,
    fileKey: document.fileKey,
    fileType: document.fileType ?? null,
    fileSize: document.fileSize ?? null,
    createdAt: document.createdAt.toISOString(),
    uploaderName: document.uploadedBy.name
  }));

  const bids = workOrder.bids.map((bid) => ({
    id: bid.id,
    contractorName: bid.contractor.companyName,
    creatorName: bid.createdBy?.name ?? "System",
    reviewerName: bid.reviewedBy?.name ?? null,
    parentBidId: bid.parentBidId ?? null,
    type: bid.type,
    status: bid.status,
    internalReviewStatus: bid.internalReviewStatus,
    clientSubmissionStatus: bid.clientSubmissionStatus,
    amountCents: bid.amountCents,
    thresholdAmountCents: bid.thresholdAmountCents ?? null,
    requiresClientApproval: bid.requiresClientApproval,
    reason: bid.reason ?? null,
    internalReviewNote: bid.internalReviewNote ?? null,
    clientSubmissionNote: bid.clientSubmissionNote ?? null,
    clientReference: bid.clientReference ?? null,
    createdAt: bid.createdAt.toISOString(),
    submittedAt: bid.submittedAt.toISOString(),
    reviewedAt: bid.reviewedAt?.toISOString() ?? null,
    clientSubmittedAt: bid.clientSubmittedAt?.toISOString() ?? null,
    lineItems: bid.lineItems.map((lineItem) => ({
      id: lineItem.id,
      lineCode: lineItem.lineCode,
      description: lineItem.description,
      quantity: lineItem.quantity,
      unitPriceCents: lineItem.unitPriceCents,
      totalPriceCents: lineItem.totalPriceCents
    }))
  }));

  const qcReviews = workOrder.qcReviews.map((review) => ({
    id: review.id,
    reviewerName: review.reviewer.name,
    status: review.status,
    score: review.score ?? null,
    summary: review.summary ?? null,
    checklist: toRecord(review.checklist),
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString()
  }));

  const syncLogs = workOrder.clientSyncLogs.map((log) => ({
    id: log.id,
    type: log.type,
    status: log.status,
    initiatedByName: log.initiatedBy?.name ?? null,
    requestSummary: toRecord(log.requestSummary),
    responseSummary: toRecord(log.responseSummary),
    exportReference: log.exportReference ?? null,
    attemptedAt: log.attemptedAt.toISOString(),
    completedAt: log.completedAt?.toISOString() ?? null,
    errorSummary: log.errorSummary ?? null
  }));

  const propertyHistory = propertyHistoryRecords.map((event) => ({
    id: event.id,
    referenceNumber: event.referenceNumber ?? null,
    eventType: event.eventType,
    serviceType: event.serviceType ?? null,
    status: event.status ?? null,
    contractorName: event.contractor?.companyName ?? null,
    summary: event.summary,
    note: event.note ?? null,
    createdAt: event.createdAt.toISOString()
  }));

  const invoices = workOrder.invoices.map((invoice) => ({
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber ?? null,
    status: invoice.status,
    subtotalCents: invoice.subtotalCents,
    feesCents: invoice.feesCents,
    deductionAmountCents: invoice.deductionAmountCents,
    totalCents: invoice.totalCents,
    notes: invoice.notes ?? null,
    submittedAt: invoice.submittedAt?.toISOString() ?? null,
    dueAt: invoice.dueAt?.toISOString() ?? null,
    paidAt: invoice.paidAt?.toISOString() ?? null
  }));

  const propertyProfile = workOrder.propertyReference
    ? propertyProfileMap.get(workOrder.propertyReference) ?? null
    : null;

  const activityFeed = buildActivityFeed({
    timeline,
    notes,
    tasks,
    syncLogs,
    audits: workOrder.auditLogs.map((audit) => ({
      id: audit.id,
      summary: audit.summary,
      action: audit.action,
      createdAt: audit.createdAt.toISOString(),
      actorName: audit.actor?.name ?? null
    }))
  });

  return {
    ...base,
    propertyReference: workOrder.propertyReference ?? null,
    etaAt: workOrder.etaAt?.toISOString() ?? null,
    processorName: workOrder.processor?.name ?? null,
    coordinatorName: workOrder.coordinator?.name ?? assignmentHistory[0]?.assignedByName ?? null,
    bidStatus: deriveBidStatus(bids),
    invoiceStatus: deriveInvoiceStatus(
      invoices.map((invoice) => invoice.status),
      workOrder.billingRecords.map((record) => record.status)
    ),
    client: workOrder.client
      ? {
          id: workOrder.client.id,
          name: workOrder.client.name,
          code: workOrder.client.code,
          slug: workOrder.client.slug,
          status: workOrder.client.status,
          requiresQc: workOrder.client.requiresQc,
          defaultDueDays: workOrder.client.defaultDueDays
        }
      : null,
    contractor: workOrder.currentContractor
      ? {
          id: workOrder.currentContractor.id,
          companyName: workOrder.currentContractor.companyName,
          score: workOrder.currentContractor.score,
          contactName: workOrder.currentContractor.contactName,
          email: workOrder.currentContractor.email,
          phone: workOrder.currentContractor.phone,
          status: workOrder.currentContractor.status,
          city: workOrder.currentContractor.city,
          stateCode: workOrder.currentContractor.stateCode,
          postalCode: workOrder.currentContractor.postalCode,
          isPreferred: workOrder.currentContractor.isPreferred
        }
      : null,
    notes,
    attachments,
    photos,
    services,
    tasks,
    documents,
    bids,
    qcReviews,
    syncLogs,
    propertyHistory,
    invoices,
    propertyProfile,
    activityFeed,
    assignmentHistory,
    timeline,
    availableTransitions: getAvailableTransitions(workOrder.status, accessContext),
    moduleCounts: {
      notes: notes.length,
      attachments: attachments.length,
      assignments: assignmentHistory.length,
      photos: photos.length,
      services: services.length,
      tasks: tasks.length,
      documents: documents.length,
      syncLogs: syncLogs.length
    }
  };
}

export async function listWorkOrderTaskAssigneesForView(): Promise<WorkOrderTaskAssigneeOption[]> {
  if (isDemoModeEnabled()) {
    return demoUsers
      .filter((user) => user.roles.some((role) => role !== "CONTRACTOR"))
      .map((user) => ({
        id: user.id,
        name: user.name,
        roles: [...user.roles]
      }))
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      roles: {
        select: {
          role: {
            select: {
              code: true
            }
          }
        }
      }
    },
    orderBy: {
      name: "asc"
    }
  });

  return users
    .map((user) => ({
      id: user.id,
      name: user.name,
      roles: user.roles.map((entry) => entry.role.code)
    }))
    .filter((user) => user.roles.some((role) => role !== "CONTRACTOR"));
}

export async function listContractorPortalWorkOrdersForView(
  accessContext: WorkOrderAccessContext
): Promise<WorkOrderDetail[]> {
  if (!accessContext.contractorId) {
    return [];
  }

  if (isDemoModeEnabled()) {
    return demoWorkOrders
      .filter((workOrder) => workOrder.currentContractorId === accessContext.contractorId)
      .map((workOrder) => buildDemoWorkOrderDetail(workOrder, accessContext))
      .sort(comparePortalWorkOrders);
  }

  const rows = await prisma.workOrder.findMany({
    where: {
      currentContractorId: accessContext.contractorId
    },
    select: {
      id: true
    },
    orderBy: {
      contractorDueDate: "asc"
    }
  });

  const details = await Promise.all(
    rows.map(async (row) => getWorkOrderDetailForView(row.id, accessContext))
  );

  return details.filter((item): item is WorkOrderDetail => Boolean(item)).sort(comparePortalWorkOrders);
}

function listDemoWorkOrdersForView(
  filters: WorkOrderFilters,
  savedViews: InternalWorkOrderSavedView[],
  activeColumns: string[]
): WorkOrderListResult {
  const rows = demoWorkOrders.map((workOrder) => buildDemoWorkOrderListItem(workOrder));
  const filteredRows = rows.filter((row) => matchesFilters(row, filters));
  const sortedRows = filteredRows.sort((left, right) => compareWorkOrders(left, right, filters.sortBy, filters.sortDir));
  const pagination = buildPagination(sortedRows.length, filters.page, filters.pageSize, filters.sortBy, filters.sortDir);
  const paginatedRows = sortedRows.slice(
    pagination.startItem > 0 ? pagination.startItem - 1 : 0,
    pagination.endItem
  );

  return {
    filters,
    activeColumns,
    rows: paginatedRows,
    summary: buildWorkOrderListSummary(filteredRows),
    pagination,
    savedViews: savedViews.map((view) => ({
      id: view.id,
      name: view.name,
      description: view.description,
      isSystem: view.isSystem,
      isShared: view.isShared,
      columns: view.columns,
      href: buildSavedViewHref(view.id)
    })),
    facets: buildWorkOrderFacets(rows)
  };
}

function buildDemoWorkOrderListItem(workOrder: (typeof demoWorkOrders)[number]): WorkOrderListItem {
  const client = clientMap.get(workOrder.clientId);
  const coordinator = workOrder.coordinatorId ? userMap.get(workOrder.coordinatorId) : null;
  const currentContractor = workOrder.currentContractorId
    ? contractorMap.get(workOrder.currentContractorId)
    : null;
  const photos = demoPhotos.filter((photo) => photo.workOrderId === workOrder.id);
  const attachments = demoAttachments.filter((attachment) => attachment.workOrderId === workOrder.id);
  const invoices = demoInvoices.filter((invoice) => invoice.workOrderId === workOrder.id);
  const billingRecords = demoBillingRecords.filter((record) => record.workOrderId === workOrder.id);
  const lastTimelineEvent = [...workOrder.timeline].sort(compareCreatedAtDesc)[0] ?? null;
  const dueDate = workOrder.contractorDueDate ?? workOrder.clientDueDate ?? null;
  const bidStatus = deriveBidStatus(
    workOrder.bids.map((bid) => ({
      createdAt: bid.createdAt,
      status: bid.status,
      clientSubmissionStatus: bid.clientSubmissionStatus
    }))
  );
  const invoiceStatus = deriveInvoiceStatus(
    invoices.map((invoice) => invoice.status),
    billingRecords.map((record) => record.status)
  );

  return {
    id: workOrder.id,
    orderNumber: workOrder.orderNumber,
    externalRef: workOrder.externalRef ?? null,
    propertyReference: workOrder.propertyReference ?? null,
    clientId: workOrder.clientId,
    coordinatorId: workOrder.coordinatorId ?? null,
    address1: workOrder.address1,
    city: workOrder.city,
    stateCode: workOrder.stateCode,
    postalCode: workOrder.postalCode,
    propertyType: workOrder.propertyType,
    occupancyStatus: workOrder.occupancyStatus,
    serviceType: workOrder.serviceType,
    priority: workOrder.priority,
    status: workOrder.status,
    clientDueDate: workOrder.clientDueDate ?? null,
    contractorDueDate: workOrder.contractorDueDate ?? null,
    approvedAmountCents: workOrder.approvedAmountCents ?? null,
    instructions: workOrder.instructions ?? null,
    currentContractorId: workOrder.currentContractorId ?? null,
    clientName: client?.name ?? "Unknown client",
    clientCode: client?.code ?? "N/A",
    contractorName: currentContractor?.companyName ?? "Unassigned",
    contractorScore: currentContractor?.score ?? null,
    coordinatorName: coordinator?.name ?? "Unassigned",
    photoCount: photos.length,
    attachmentCount: attachments.length,
    noteCount: workOrder.notes.length,
    assignmentCount: workOrder.assignments.length,
    historyCount: workOrder.timeline.length + workOrder.notes.length + workOrder.assignments.length,
    dueDate,
    dueState: getDueState(dueDate),
    isOpen: isOpenWorkOrder(workOrder.status),
    needsAttention: isAttentionWorkOrder(workOrder.status),
    bidStatus,
    invoiceStatus,
    updatedAt: lastTimelineEvent?.createdAt ?? dueDate ?? new Date().toISOString(),
    lastActivityAt: lastTimelineEvent?.createdAt ?? null,
    lastActivitySummary: lastTimelineEvent?.reason ?? "No recent activity",
    searchIndex: [
      workOrder.orderNumber,
      workOrder.externalRef,
      workOrder.propertyReference,
      workOrder.address1,
      workOrder.city,
      workOrder.stateCode,
      client?.name,
      client?.code,
      currentContractor?.companyName,
      coordinator?.name
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
  };
}

function buildDemoWorkOrderDetail(
  workOrder: (typeof demoWorkOrders)[number],
  accessContext: WorkOrderAccessContext
): WorkOrderDetail {
  const base = buildDemoWorkOrderListItem(workOrder);
  const services = demoWorkOrderServices
    .filter((service) => service.workOrderId === workOrder.id)
    .map((service) => ({
      id: service.id,
      serviceType: service.serviceType,
      serviceName: service.serviceName,
      instructions: service.instructions ?? null,
      measurements: service.measurements,
      quantity: service.quantity ?? null,
      unit: service.unit ?? null,
      notes: service.notes ?? null,
      status: service.status,
      bidAmountCents: service.bidAmountCents ?? null,
      clientAmountCents: service.clientAmountCents ?? null,
      contractorAmountCents: service.contractorAmountCents ?? null,
      completionState: service.completionState,
      officeResults: service.officeResults,
      fieldResults: service.fieldResults,
      requiredPhotoChecklist: service.requiredPhotoChecklist,
      sortOrder: service.sortOrder
    }))
    .sort((left, right) => left.sortOrder - right.sortOrder);

  const attachments = demoAttachments
    .filter((attachment) => attachment.workOrderId === workOrder.id)
    .map((attachment) => ({
      id: attachment.id,
      noteId: attachment.noteId ?? null,
      fileName: attachment.fileName,
      fileKey: attachment.fileKey,
      fileType: attachment.fileType ?? null,
      fileSize: attachment.fileSize ?? null,
      category: attachment.category,
      createdAt: attachment.createdAt,
      uploaderName: userMap.get(attachment.uploadedById)?.name ?? "Unknown uploader"
    }))
    .sort(compareCreatedAtDesc);

  const visibleNotes = workOrder.notes.filter((note) => canViewNote(note.visibility, accessContext));
  const notes = visibleNotes
    .map((note) => ({
      id: note.id,
      authorId: note.authorId,
      authorName: userMap.get(note.authorId)?.name ?? "Unknown author",
      parentId: note.parentId ?? null,
      subject: note.subject ?? null,
      kind: note.kind ?? "NOTE",
      visibility: note.visibility,
      body: note.body,
      createdAt: note.createdAt,
      attachments: attachments.filter((attachment) => attachment.noteId === note.id)
    }))
    .sort(compareCreatedAtDesc);

  const filteredAttachments = attachments.filter((attachment) => {
    if (!isContractorAccess(accessContext)) {
      return true;
    }

    if (!attachment.noteId) {
      return true;
    }

    return visibleNotes.some((note) => note.id === attachment.noteId);
  });

  const assignmentHistory = [...workOrder.assignments]
    .map((assignment) => ({
      id: assignment.id,
      contractorId: assignment.contractorId,
      contractorName: contractorMap.get(assignment.contractorId)?.companyName ?? "Unknown contractor",
      assignedById: assignment.assignedById,
      assignedByName: userMap.get(assignment.assignedById)?.name ?? "Unknown user",
      sequence: assignment.sequence,
      status: assignment.status,
      assignedAt: assignment.assignedAt,
      acceptedAt: assignment.acceptedAt ?? null,
      dueAt: assignment.dueAt ?? null,
      message: assignment.message ?? null,
      reason: assignment.reason ?? null
    }))
    .sort((left, right) => right.sequence - left.sequence);

  const timeline = [...workOrder.timeline]
    .map((event) => ({
      id: event.id,
      fromStatus: event.fromStatus,
      toStatus: event.toStatus,
      reason: event.reason,
      createdAt: event.createdAt,
      actorName: event.changedById ? userMap.get(event.changedById)?.name ?? "Unknown user" : undefined
    }))
    .sort(compareCreatedAtAsc);

  const photos = demoPhotos
    .filter((photo) => photo.workOrderId === workOrder.id)
    .map((photo) => ({
      id: photo.id,
      serviceId: photo.serviceId ?? null,
      category: photo.category,
      stage: photo.stage ?? null,
      label: photo.label ?? null,
      isLabeled: photo.isLabeled ?? false,
      fileName: photo.fileName,
      fileKey: photo.fileKey,
      caption: photo.caption ?? null,
      takenAt: photo.takenAt ?? null,
      metadata: photo.metadata ?? null,
      createdAt: photo.createdAt,
      uploaderName: photo.uploadedById ? userMap.get(photo.uploadedById)?.name ?? "Unknown uploader" : "Unknown uploader"
    }))
    .sort(compareCreatedAtDesc);

  const tasks = demoWorkOrderTasks
    .filter((task) => task.workOrderId === workOrder.id)
    .map((task) => ({
      id: task.id,
      title: task.title,
      description: task.description ?? null,
      status: task.status,
      priority: task.priority,
      dueAt: task.dueAt ?? null,
      completedAt: task.completedAt ?? null,
      createdAt: task.createdAt,
      createdByName: userMap.get(task.createdById)?.name ?? "Unknown user",
      assignedToName: task.assignedToId ? userMap.get(task.assignedToId)?.name ?? "Unknown user" : null
    }))
    .sort(compareCreatedAtDesc);

  const documents = demoWorkOrderDocuments
    .filter((document) => document.workOrderId === workOrder.id)
    .map((document) => ({
      id: document.id,
      serviceId: document.serviceId ?? null,
      category: document.category,
      visibility: document.visibility,
      label: document.label ?? null,
      fileName: document.fileName,
      fileKey: document.fileKey,
      fileType: document.fileType ?? null,
      fileSize: document.fileSize ?? null,
      createdAt: document.createdAt,
      uploaderName: userMap.get(document.uploadedById)?.name ?? "Unknown uploader"
    }))
    .sort(compareCreatedAtDesc);

  const bids = [...workOrder.bids]
    .map((bid) => ({
      id: bid.id,
      contractorName: contractorMap.get(bid.contractorId)?.companyName ?? "Unknown contractor",
      creatorName: bid.createdById ? userMap.get(bid.createdById)?.name ?? "System" : "System",
      reviewerName: bid.reviewedById ? userMap.get(bid.reviewedById)?.name ?? "Unknown reviewer" : null,
      parentBidId: bid.parentBidId ?? null,
      type: bid.type,
      status: bid.status,
      internalReviewStatus: bid.internalReviewStatus,
      clientSubmissionStatus: bid.clientSubmissionStatus,
      amountCents: bid.amountCents,
      thresholdAmountCents: bid.thresholdAmountCents ?? null,
      requiresClientApproval: bid.requiresClientApproval,
      reason: bid.reason ?? null,
      internalReviewNote: bid.internalReviewNote ?? null,
      clientSubmissionNote: bid.clientSubmissionNote ?? null,
      clientReference: bid.clientReference ?? null,
      createdAt: bid.createdAt,
      submittedAt: bid.submittedAt,
      reviewedAt: bid.reviewedAt ?? null,
      clientSubmittedAt: bid.clientSubmittedAt ?? null,
      lineItems: bid.lineItems.map((lineItem) => ({
        id: lineItem.id,
        lineCode: lineItem.lineCode,
        description: lineItem.description,
        quantity: lineItem.quantity,
        unitPriceCents: lineItem.unitPriceCents,
        totalPriceCents: lineItem.totalPriceCents
      }))
    }))
    .sort(compareCreatedAtDesc);

  const qcReviews = [...workOrder.qcReviews]
    .map((review) => ({
      id: review.id,
      reviewerName: userMap.get(review.reviewerId)?.name ?? "Unknown reviewer",
      status: review.status,
      score: review.score ?? null,
      summary: review.summary ?? null,
      checklist: toRecord(review.checklist as Prisma.JsonValue | null),
      createdAt: workOrder.timeline[workOrder.timeline.length - 1]?.createdAt ?? new Date().toISOString(),
      updatedAt: workOrder.timeline[workOrder.timeline.length - 1]?.createdAt ?? new Date().toISOString()
    }))
    .sort(compareCreatedAtDesc);

  const syncLogs = demoClientSyncLogs
    .filter((log) => log.workOrderId === workOrder.id)
    .map((log) => ({
      id: log.id,
      type: log.type,
      status: log.status,
      initiatedByName: log.initiatedById ? userMap.get(log.initiatedById)?.name ?? "Unknown user" : null,
      requestSummary: log.requestSummary ?? null,
      responseSummary: log.responseSummary ?? null,
      exportReference: log.exportReference ?? null,
      attemptedAt: log.attemptedAt,
      completedAt: log.completedAt ?? null,
      errorSummary: log.errorSummary ?? null
    }))
    .sort((left, right) => right.attemptedAt.localeCompare(left.attemptedAt));

  const propertyHistory = workOrder.propertyReference
    ? demoPropertyHistoryEvents
        .filter((event) => event.propertyReference === workOrder.propertyReference)
        .map((event) => ({
          id: event.id,
          referenceNumber: event.referenceNumber ?? null,
          eventType: event.eventType,
          serviceType: event.serviceType ?? null,
          status: event.status ?? null,
          contractorName: event.contractorId ? contractorMap.get(event.contractorId)?.companyName ?? "Unknown contractor" : null,
          summary: event.summary,
          note: event.note ?? null,
          createdAt: event.createdAt
        }))
        .sort(compareCreatedAtDesc)
    : [];

  const invoices = demoInvoices
    .filter((invoice) => invoice.workOrderId === workOrder.id)
    .map((invoice) => ({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber ?? null,
      status: invoice.status,
      subtotalCents: invoice.subtotalCents,
      feesCents: invoice.feesCents,
      deductionAmountCents: invoice.deductionAmountCents,
      totalCents: invoice.totalCents,
      notes: invoice.notes ?? null,
      submittedAt: invoice.submittedAt ?? null,
      dueAt: invoice.dueAt ?? null,
      paidAt: invoice.paidAt ?? null
    }))
    .sort((left, right) => (right.submittedAt ?? right.dueAt ?? "").localeCompare(left.submittedAt ?? left.dueAt ?? ""));

  const propertyProfile = workOrder.propertyReference
    ? propertyProfileMap.get(workOrder.propertyReference) ?? null
    : null;

  const activityFeed = buildActivityFeed({
    timeline,
    notes,
    tasks,
    syncLogs,
    audits: demoAuditLogs
      .filter((audit) => audit.workOrderId === workOrder.id)
      .map((audit) => ({
        id: audit.id,
        summary: audit.summary,
        action: audit.action,
        createdAt: audit.createdAt,
        actorName: audit.actorId ? userMap.get(audit.actorId)?.name ?? "System" : "System"
      }))
  });

  return {
    ...base,
    propertyReference: workOrder.propertyReference ?? null,
    etaAt: workOrder.etaAt ?? null,
    processorName: userMap.get(workOrder.processorId)?.name ?? null,
    coordinatorName:
      (workOrder.coordinatorId ? userMap.get(workOrder.coordinatorId)?.name : undefined) ??
      assignmentHistory[0]?.assignedByName ??
      null,
    bidStatus: deriveBidStatus(bids),
    invoiceStatus: deriveInvoiceStatus(
      invoices.map((invoice) => invoice.status),
      demoBillingRecords.filter((record) => record.workOrderId === workOrder.id).map((record) => record.status)
    ),
    client: (() => {
      const client = clientMap.get(workOrder.clientId);

      if (!client) {
        return null;
      }

      return {
        id: client.id,
        name: client.name,
        code: client.code,
        slug: client.slug,
        status: client.status,
        requiresQc: client.requiresQc,
        defaultDueDays: client.defaultDueDays
      };
    })(),
    contractor: (() => {
      if (!workOrder.currentContractorId) {
        return null;
      }

      const contractor = contractorMap.get(workOrder.currentContractorId);

      if (!contractor) {
        return null;
      }

      return {
        id: contractor.id,
        companyName: contractor.companyName,
        score: contractor.score,
        contactName: contractor.contactName,
        email: contractor.email,
        phone: contractor.phone ?? null,
        status: contractor.status,
        city: contractor.city ?? null,
        stateCode: contractor.stateCode ?? null,
        postalCode: contractor.postalCode ?? null,
        isPreferred: contractor.isPreferred
      };
    })(),
    notes,
    attachments: filteredAttachments,
    photos,
    services,
    tasks,
    documents,
    bids,
    qcReviews,
    syncLogs,
    propertyHistory,
    invoices,
    propertyProfile,
    activityFeed,
    assignmentHistory,
    timeline,
    availableTransitions: getAvailableTransitions(workOrder.status, accessContext),
    moduleCounts: {
      notes: notes.length,
      attachments: filteredAttachments.length,
      assignments: assignmentHistory.length,
      photos: photos.length,
      services: services.length,
      tasks: tasks.length,
      documents: documents.length,
      syncLogs: syncLogs.length
    }
  };
}

function normalizeMeasurementList(value: Prisma.JsonValue | null | undefined): WorkOrderDetailServiceMeasurement[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(isJsonObject)
    .map((item) => ({
      label: typeof item.label === "string" ? item.label : "Measurement",
      value: typeof item.value === "string" ? item.value : String(item.value ?? ""),
      unit: typeof item.unit === "string" ? item.unit : undefined
    }));
}

function comparePortalWorkOrders(left: WorkOrderDetail, right: WorkOrderDetail) {
  const leftDue = left.contractorDueDate ?? left.clientDueDate ?? "";
  const rightDue = right.contractorDueDate ?? right.clientDueDate ?? "";

  if (leftDue !== rightDue) {
    return leftDue.localeCompare(rightDue);
  }

  return left.orderNumber.localeCompare(right.orderNumber);
}

function normalizeResultList(value: Prisma.JsonValue | null | undefined): WorkOrderDetailResultField[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(isJsonObject)
    .map((item) => ({
      label: typeof item.label === "string" ? item.label : "Result",
      value: typeof item.value === "string" ? item.value : String(item.value ?? ""),
      tone: typeof item.tone === "string" ? item.tone : undefined
    }));
}

function isJsonObject(value: Prisma.JsonValue): value is Prisma.JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toRecord(value: Prisma.JsonValue | null | undefined): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function deriveBidStatus(
  bids: Pick<WorkOrderDetailBid, "createdAt" | "status" | "clientSubmissionStatus">[]
): WorkOrderBidStatus {
  if (bids.length === 0) {
    return "NO_BID";
  }

  const latestBid = [...bids].sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  return (latestBid.clientSubmissionStatus !== "NOT_REQUIRED"
    ? latestBid.clientSubmissionStatus
    : latestBid.status) as WorkOrderBidStatus;
}

function deriveInvoiceStatus(
  invoiceStatuses: string[],
  billingStatuses: string[]
): WorkOrderInvoiceStatus {
  if (invoiceStatuses.length > 0) {
    return invoiceStatuses[0] as WorkOrderInvoiceStatus;
  }

  if (billingStatuses.length > 0) {
    return billingStatuses[0] as WorkOrderInvoiceStatus;
  }

  return "NOT_READY";
}

function buildActivityFeed({
  timeline,
  notes,
  tasks,
  syncLogs,
  audits
}: {
  timeline: WorkOrderTimelineEvent[];
  notes: WorkOrderDetailNote[];
  tasks: WorkOrderDetailTask[];
  syncLogs: WorkOrderDetailClientSyncLog[];
  audits: { id: string; summary: string; action: string; createdAt: string; actorName: string | null }[];
}): WorkOrderActivityFeedItem[] {
  return [
    ...timeline.map((event) => ({
      id: `status-${event.id}`,
      type: "status" as const,
      title: `Status changed to ${event.toStatus.replaceAll("_", " ")}`,
      description: event.reason ?? "Status updated",
      createdAt: event.createdAt,
      actorName: event.actorName ?? null,
      status: event.toStatus
    })),
    ...notes.map((note) => ({
      id: `note-${note.id}`,
      type: "message" as const,
      title: note.kind === "MESSAGE" ? note.subject ?? "Message thread update" : note.subject ?? "Operational note",
      description: note.body,
      createdAt: note.createdAt,
      actorName: note.authorName,
      status: note.visibility
    })),
    ...tasks.map((task) => ({
      id: `task-${task.id}`,
      type: "task" as const,
      title: task.title,
      description: task.description ?? `${task.status.replaceAll("_", " ")} task`,
      createdAt: task.createdAt,
      actorName: task.assignedToName ?? task.createdByName,
      status: task.status
    })),
    ...syncLogs.map((log) => ({
      id: `sync-${log.id}`,
      type: "sync" as const,
      title: `${log.type.replaceAll("_", " ")} sync`,
      description: log.errorSummary ?? log.exportReference ?? "Client sync event",
      createdAt: log.attemptedAt,
      actorName: log.initiatedByName,
      status: log.status
    })),
    ...audits.map((audit) => ({
      id: `audit-${audit.id}`,
      type: "audit" as const,
      title: `${audit.action.replaceAll("_", " ")} event`,
      description: audit.summary,
      createdAt: audit.createdAt,
      actorName: audit.actorName,
      status: audit.action
    }))
  ].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

async function listDatabaseWorkOrders(filters?: WorkOrderFilters): Promise<WorkOrderListItem[]> {
  const records = await prisma.workOrder.findMany({
    where: buildDatabaseWorkOrderWhere(filters),
    select: workOrderListSelect
  });

  return records.map((record) => buildDatabaseWorkOrderListItem(record));
}

function buildDatabaseWorkOrderListItem(
  workOrder: DatabaseListWorkOrderRecord | DatabaseDetailWorkOrderRecord
): WorkOrderListItem {
  const latestEvent = [...workOrder.statusHistory].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime()
  )[0] ?? null;
  const dueDate = workOrder.contractorDueDate?.toISOString() ?? workOrder.clientDueDate?.toISOString() ?? null;
  const bidStatus = deriveBidStatus(
    workOrder.bids.map((bid) => ({
      createdAt: bid.createdAt.toISOString(),
      status: bid.status,
      clientSubmissionStatus: bid.clientSubmissionStatus
    }))
  );
  const invoiceStatus = deriveInvoiceStatus(
    workOrder.invoices.map((invoice) => invoice.status),
    workOrder.billingRecords.map((record) => record.status)
  );

  return {
    id: workOrder.id,
    orderNumber: workOrder.orderNumber,
    externalRef: workOrder.externalRef,
    propertyReference: workOrder.propertyReference ?? null,
    clientId: workOrder.clientId,
    coordinatorId: workOrder.coordinatorId ?? null,
    address1: workOrder.address1,
    city: workOrder.city,
    stateCode: workOrder.stateCode,
    postalCode: workOrder.postalCode,
    propertyType: workOrder.propertyType,
    occupancyStatus: workOrder.occupancyStatus,
    serviceType: workOrder.serviceType,
    priority: workOrder.priority,
    status: workOrder.status,
    clientDueDate: workOrder.clientDueDate?.toISOString() ?? null,
    contractorDueDate: workOrder.contractorDueDate?.toISOString() ?? null,
    approvedAmountCents: workOrder.approvedAmountCents,
    instructions: workOrder.instructions,
    currentContractorId: workOrder.currentContractorId,
    clientName: workOrder.client.name,
    clientCode: workOrder.client.code,
    contractorName: workOrder.currentContractor?.companyName ?? "Unassigned",
    contractorScore: workOrder.currentContractor?.score ?? null,
    coordinatorName: workOrder.coordinator?.name ?? "Unassigned",
    photoCount: workOrder._count.photos,
    attachmentCount: workOrder._count.attachments,
    noteCount: workOrder._count.notes,
    assignmentCount: workOrder._count.assignments,
    historyCount: workOrder._count.statusHistory + workOrder._count.notes + workOrder._count.assignments,
    dueDate,
    dueState: getDueState(dueDate),
    isOpen: isOpenWorkOrder(workOrder.status),
    needsAttention: isAttentionWorkOrder(workOrder.status),
    bidStatus,
    invoiceStatus,
    updatedAt: workOrder.updatedAt.toISOString(),
    lastActivityAt: latestEvent?.createdAt.toISOString() ?? null,
    lastActivitySummary: latestEvent?.reason ?? "No recent activity",
    searchIndex: [
      workOrder.orderNumber,
      workOrder.externalRef,
      workOrder.propertyReference,
      workOrder.address1,
      workOrder.city,
      workOrder.stateCode,
      workOrder.postalCode,
      workOrder.client.name,
      workOrder.client.code,
      workOrder.currentContractor?.companyName,
      workOrder.coordinator?.name
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
  };
}

function buildDatabaseWorkOrderWhere(filters?: WorkOrderFilters): Prisma.WorkOrderWhereInput {
  let queryWhere: Prisma.WorkOrderWhereInput = {};

  if (!filters || !hasActiveFilters(filters)) {
    return queryWhere;
  }

  const query = filters.query?.trim();
  const conditions: Prisma.WorkOrderWhereInput[] = [];

  if (query) {
    conditions.push({
      OR: [
        { orderNumber: { contains: query, mode: "insensitive" } },
        { externalRef: { contains: query, mode: "insensitive" } },
        { propertyReference: { contains: query, mode: "insensitive" } },
        { address1: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { stateCode: { contains: query, mode: "insensitive" } },
        { postalCode: { contains: query, mode: "insensitive" } },
        { client: { is: { name: { contains: query, mode: "insensitive" } } } },
        { client: { is: { code: { contains: query, mode: "insensitive" } } } },
        { currentContractor: { is: { companyName: { contains: query, mode: "insensitive" } } } }
      ]
    });
  }

  if (filters.statuses.length > 0) {
    conditions.push({
      status: {
        in: filters.statuses
      }
    });
  }

  if (filters.priorities.length > 0) {
    conditions.push({
      priority: {
        in: filters.priorities
      }
    });
  }

  if (filters.clientId) {
    conditions.push({
      clientId: filters.clientId
    });
  }

  if (filters.contractorId) {
    conditions.push({
      currentContractorId: filters.contractorId
    });
  }

  if (filters.coordinatorId) {
    conditions.push({
      coordinatorId: filters.coordinatorId
    });
  }

  if (filters.serviceType) {
    conditions.push({
      serviceType: filters.serviceType
    });
  }

  if (filters.city) {
    conditions.push({
      city: {
        contains: filters.city,
        mode: "insensitive"
      }
    });
  }

  if (filters.stateCode) {
    conditions.push({
      stateCode: {
        equals: filters.stateCode,
        mode: "insensitive"
      }
    });
  }

  if (filters.assignment === "assigned") {
    conditions.push({
      currentContractorId: {
        not: null
      }
    });
  }

  if (filters.assignment === "unassigned") {
    conditions.push({
      currentContractorId: null
    });
  }

  if (filters.queue === "open") {
    conditions.push({
      status: {
        notIn: ["COMPLETED", "CANCELLED"]
      }
    });
  }

  if (filters.queue === "attention") {
    conditions.push({
      status: {
        in: ["REBID_REQUIRED", "REVISION_REQUIRED", "QC_REVIEW", "READY_TO_ASSIGN", "ON_HOLD"]
      }
    });
  }

  if (filters.queue === "completed") {
    conditions.push({
      status: "COMPLETED"
    });
  }

  if (filters.dueFrom || filters.dueTo) {
    const dueRange: Prisma.DateTimeFilter = {};

    if (filters.dueFrom) {
      dueRange.gte = new Date(`${filters.dueFrom}T00:00:00.000Z`);
    }

    if (filters.dueTo) {
      dueRange.lte = new Date(`${filters.dueTo}T23:59:59.999Z`);
    }

    conditions.push({
      OR: [
        { contractorDueDate: dueRange },
        {
          AND: [
            {
              contractorDueDate: null
            },
            { clientDueDate: dueRange }
          ]
        }
      ]
    });
  }

  if (filters.hasPhotos === true) {
    conditions.push({
      photos: {
        some: {}
      }
    });
  }

  if (filters.hasPhotos === false) {
    conditions.push({
      photos: {
        none: {}
      }
    });
  }

  queryWhere = conditions.length > 0 ? { AND: conditions } : {};

  return queryWhere;
}

async function listWorkOrderSavedViewsForView(
  userId: string | null
): Promise<InternalWorkOrderSavedView[]> {
  if (isDemoModeEnabled()) {
    return demoWorkOrderSavedViews
      .filter((view) => view.isSystem || view.isShared || view.userId === userId)
      .map((view) => ({
        id: view.id,
        name: view.name,
        description: view.description ?? null,
        isSystem: view.isSystem,
        isShared: view.isShared,
        columns: view.columns,
        filters: {
          tracker: view.tracker ?? "all",
          pageSize: view.pageSize ?? 25,
          sortBy: view.sortBy ?? "dueDate",
          sortDir: view.sortDir ?? "asc",
          query: view.query,
          statuses: view.statuses ?? [],
          priorities: view.priorities ?? [],
          clientId: view.clientId,
          contractorId: view.contractorId,
          coordinatorId: view.coordinatorId,
          serviceType: view.serviceType,
          city: view.city,
          stateCode: view.stateCode,
          dueFrom: view.dueFrom,
          dueTo: view.dueTo,
          assignment: view.assignment,
          queue: view.queue,
          invoiceStatuses: view.invoiceStatuses ?? [],
          bidStatuses: view.bidStatuses ?? [],
          hasPhotos: view.hasPhotos
        }
      }))
      .sort((left, right) => Number(right.isSystem) - Number(left.isSystem) || left.name.localeCompare(right.name));
  }

  const records = await prisma.workOrderSavedView.findMany({
    where: {
      OR: [{ isSystem: true }, { isShared: true }, ...(userId ? [{ userId }] : [])]
    },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }]
  });

  return records.map((record) => normalizeWorkOrderSavedView(record));
}

function normalizeWorkOrderSavedView(
  record: {
    id: string;
    name: string;
    description: string | null;
    isSystem: boolean;
    isShared: boolean;
    filters: Prisma.JsonValue;
    columns: Prisma.JsonValue;
    sortBy: string | null;
    sortDirection: string | null;
  }
): InternalWorkOrderSavedView {
  const filters = toRecord(record.filters) ?? {};
  const columns = Array.isArray(record.columns)
    ? record.columns.filter((value): value is string => typeof value === "string")
    : [...defaultWorkOrderQueueColumns];

  return {
    id: record.id,
    name: record.name,
    description: record.description,
    isSystem: record.isSystem,
    isShared: record.isShared,
    columns: columns.length > 0 ? columns : [...defaultWorkOrderQueueColumns],
    filters: {
      tracker:
        typeof filters.tracker === "string" && filters.tracker
          ? (filters.tracker as WorkOrderFilters["tracker"])
          : "all",
      pageSize:
        typeof filters.pageSize === "number" && [25, 50, 100].includes(filters.pageSize)
          ? (filters.pageSize as WorkOrderFilters["pageSize"])
          : 25,
      sortBy: isValidSortField(record.sortBy) ? record.sortBy : "dueDate",
      sortDir: record.sortDirection === "desc" ? "desc" : "asc",
      query: typeof filters.query === "string" ? filters.query : undefined,
      statuses: Array.isArray(filters.statuses)
        ? filters.statuses.filter((value): value is WorkOrderStatus => typeof value === "string")
        : [],
      priorities: Array.isArray(filters.priorities)
        ? filters.priorities.filter((value): value is WorkOrderPriority => typeof value === "string")
        : [],
      clientId: typeof filters.clientId === "string" ? filters.clientId : undefined,
      contractorId: typeof filters.contractorId === "string" ? filters.contractorId : undefined,
      coordinatorId: typeof filters.coordinatorId === "string" ? filters.coordinatorId : undefined,
      serviceType: typeof filters.serviceType === "string" ? (filters.serviceType as WorkOrderServiceType) : undefined,
      city: typeof filters.city === "string" ? filters.city : undefined,
      stateCode: typeof filters.stateCode === "string" ? filters.stateCode : undefined,
      dueFrom: typeof filters.dueFrom === "string" ? filters.dueFrom : undefined,
      dueTo: typeof filters.dueTo === "string" ? filters.dueTo : undefined,
      assignment:
        filters.assignment === "assigned" || filters.assignment === "unassigned"
          ? filters.assignment
          : undefined,
      queue:
        filters.queue === "open" || filters.queue === "attention" || filters.queue === "completed"
          ? filters.queue
          : undefined,
      invoiceStatuses: Array.isArray(filters.invoiceStatuses)
        ? filters.invoiceStatuses.filter((value): value is WorkOrderInvoiceStatus => typeof value === "string")
        : [],
      bidStatuses: Array.isArray(filters.bidStatuses)
        ? filters.bidStatuses.filter((value): value is WorkOrderBidStatus => typeof value === "string")
        : [],
      hasPhotos: typeof filters.hasPhotos === "boolean" ? filters.hasPhotos : undefined
    }
  };
}

function resolveWorkOrderFilters(
  requestedFilters: WorkOrderFilters,
  savedViews: InternalWorkOrderSavedView[]
) {
  const defaultFilters = createEmptyWorkOrderFilters();
  const activeView = requestedFilters.viewId
    ? savedViews.find((view) => view.id === requestedFilters.viewId)
    : undefined;
  const base = activeView?.filters ?? {};

  return {
    ...defaultFilters,
    ...base,
    ...requestedFilters,
    viewId: activeView ? activeView.id : undefined,
    tracker: requestedFilters.tracker !== "all" ? requestedFilters.tracker : base.tracker ?? "all",
    page: requestedFilters.page,
    pageSize: requestedFilters.pageSize !== 25 ? requestedFilters.pageSize : base.pageSize ?? 25,
    sortBy: requestedFilters.sortBy !== "dueDate" ? requestedFilters.sortBy : base.sortBy ?? "dueDate",
    sortDir: requestedFilters.sortDir !== "asc" ? requestedFilters.sortDir : base.sortDir ?? "asc",
    query: requestedFilters.query ?? base.query,
    statuses: requestedFilters.statuses.length > 0 ? requestedFilters.statuses : base.statuses ?? [],
    priorities: requestedFilters.priorities.length > 0 ? requestedFilters.priorities : base.priorities ?? [],
    clientId: requestedFilters.clientId ?? base.clientId,
    contractorId: requestedFilters.contractorId ?? base.contractorId,
    coordinatorId: requestedFilters.coordinatorId ?? base.coordinatorId,
    serviceType: requestedFilters.serviceType ?? base.serviceType,
    city: requestedFilters.city ?? base.city,
    stateCode: requestedFilters.stateCode ?? base.stateCode,
    dueFrom: requestedFilters.dueFrom ?? base.dueFrom,
    dueTo: requestedFilters.dueTo ?? base.dueTo,
    assignment: requestedFilters.assignment ?? base.assignment,
    queue: requestedFilters.queue ?? base.queue,
    invoiceStatuses:
      requestedFilters.invoiceStatuses.length > 0
        ? requestedFilters.invoiceStatuses
        : base.invoiceStatuses ?? [],
    bidStatuses:
      requestedFilters.bidStatuses.length > 0 ? requestedFilters.bidStatuses : base.bidStatuses ?? [],
    hasPhotos: requestedFilters.hasPhotos ?? base.hasPhotos
  } satisfies WorkOrderFilters;
}

function buildSavedViewHref(viewId: string) {
  return `/work-orders?view=${encodeURIComponent(viewId)}`;
}

function getActiveColumns(filters: WorkOrderFilters, savedViews: InternalWorkOrderSavedView[]) {
  const activeView = filters.viewId ? savedViews.find((view) => view.id === filters.viewId) : undefined;
  return activeView?.columns.length ? activeView.columns : [...defaultWorkOrderQueueColumns];
}

function buildWorkOrderListSummary(rows: WorkOrderListItem[]): WorkOrderListSummary {
  return {
    total: rows.length,
    open: rows.filter((row) => row.isOpen).length,
    unassigned: rows.filter((row) => !row.currentContractorId).length,
    assigned: rows.filter((row) => Boolean(row.currentContractorId)).length,
    fieldComplete: rows.filter((row) =>
      ["SUBMITTED", "QC_REVIEW", "QC_APPROVED", "CLIENT_SUBMITTED", "COMPLETED"].includes(row.status)
    ).length,
    officeApproved: rows.filter((row) =>
      ["QC_APPROVED", "CLIENT_SUBMITTED", "COMPLETED"].includes(row.status)
    ).length,
    sentToClient: rows.filter((row) => row.status === "CLIENT_SUBMITTED").length,
    closed: rows.filter((row) => row.status === "COMPLETED").length,
    cancelled: rows.filter((row) => row.status === "CANCELLED").length,
    overdue: rows.filter((row) => row.dueState === "overdue").length
  };
}

function buildWorkOrderFacets(rows: WorkOrderListItem[]) {
  return {
    clients: buildFacetOptions(rows, (row) => ({ id: row.clientId, label: row.clientName })),
    contractors: buildFacetOptions(
      rows.filter((row) => row.currentContractorId),
      (row) => ({ id: row.currentContractorId ?? "", label: row.contractorName })
    ),
    coordinators: buildFacetOptions(
      rows.filter((row) => row.coordinatorId),
      (row) => ({ id: row.coordinatorId ?? "", label: row.coordinatorName })
    ),
    serviceTypes: Array.from(new Set(rows.map((row) => row.serviceType)))
      .map((serviceType) => ({
        id: serviceType,
        label: serviceType.replaceAll("_", " "),
        count: rows.filter((row) => row.serviceType === serviceType).length
      }))
      .sort((left, right) => left.label.localeCompare(right.label)),
    cities: buildFacetOptions(rows, (row) => ({ id: row.city, label: row.city })),
    states: buildFacetOptions(rows, (row) => ({ id: row.stateCode, label: row.stateCode }))
  };
}

function buildFacetOptions(
  rows: WorkOrderListItem[],
  getValue: (row: WorkOrderListItem) => { id: string; label: string }
) {
  return Array.from(
    rows.reduce((map, row) => {
      const value = getValue(row);
      const entry = map.get(value.id);
      map.set(value.id, {
        id: value.id,
        name: value.label,
        label: value.label,
        count: (entry?.count ?? 0) + 1
      });
      return map;
    }, new Map<string, { id: string; name: string; label: string; count: number }>())
      .values()
  ).sort((left, right) => left.label.localeCompare(right.label));
}

function buildPagination(
  totalItems: number,
  page: number,
  pageSize: number,
  sortBy: WorkOrderListSortField,
  sortDir: WorkOrderSortDirection
): WorkOrderListPagination {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = totalItems === 0 ? 0 : Math.min(totalItems, safePage * pageSize);

  return {
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
    sortBy,
    sortDir,
    hasPreviousPage: safePage > 1,
    hasNextPage: safePage < totalPages,
    startItem,
    endItem
  };
}

function matchesFilters(row: WorkOrderListItem, filters: WorkOrderFilters) {
  if (!matchesTracker(row, filters.tracker)) {
    return false;
  }

  if (filters.query && !row.searchIndex.includes(filters.query.toLowerCase())) {
    return false;
  }

  if (filters.statuses.length > 0 && !filters.statuses.includes(row.status)) {
    return false;
  }

  if (filters.priorities.length > 0 && !filters.priorities.includes(row.priority)) {
    return false;
  }

  if (filters.clientId && row.clientId !== filters.clientId) {
    return false;
  }

  if (filters.contractorId && row.currentContractorId !== filters.contractorId) {
    return false;
  }

  if (filters.coordinatorId && row.coordinatorId !== filters.coordinatorId) {
    return false;
  }

  if (filters.serviceType && row.serviceType !== filters.serviceType) {
    return false;
  }

  if (filters.city && row.city.toLowerCase() !== filters.city.toLowerCase()) {
    return false;
  }

  if (filters.stateCode && row.stateCode.toLowerCase() !== filters.stateCode.toLowerCase()) {
    return false;
  }

  if (filters.assignment === "assigned" && !row.currentContractorId) {
    return false;
  }

  if (filters.assignment === "unassigned" && row.currentContractorId) {
    return false;
  }

  if (filters.queue === "open" && !row.isOpen) {
    return false;
  }

  if (filters.queue === "attention" && !row.needsAttention) {
    return false;
  }

  if (filters.queue === "completed" && row.status !== "COMPLETED") {
    return false;
  }

  if (filters.invoiceStatuses.length > 0 && !filters.invoiceStatuses.includes(row.invoiceStatus)) {
    return false;
  }

  if (filters.bidStatuses.length > 0 && !filters.bidStatuses.includes(row.bidStatus)) {
    return false;
  }

  if (typeof filters.hasPhotos === "boolean") {
    if (filters.hasPhotos && row.photoCount === 0) {
      return false;
    }

    if (!filters.hasPhotos && row.photoCount > 0) {
      return false;
    }
  }

  if ((filters.dueFrom || filters.dueTo) && !isDueDateWithinRange(row.dueDate, filters.dueFrom, filters.dueTo)) {
    return false;
  }

  return true;
}

function matchesTracker(row: WorkOrderListItem, tracker: WorkOrderFilters["tracker"]) {
  if (tracker === "all") {
    return true;
  }

  if (tracker === "completion") {
    return ["ASSIGNED", "ACCEPTED", "IN_FIELD", "SUBMITTED", "QC_REVIEW", "QC_APPROVED", "CLIENT_SUBMITTED"].includes(row.status);
  }

  if (tracker === "new-contractor") {
    return !row.currentContractorId || ["READY_TO_ASSIGN", "ASSIGNED", "ON_HOLD"].includes(row.status);
  }

  if (tracker === "qc") {
    return ["SUBMITTED", "QC_REVIEW", "REVISION_REQUIRED"].includes(row.status);
  }

  if (tracker === "awaiting-client") {
    return ["QC_APPROVED", "CLIENT_SUBMITTED"].includes(row.status);
  }

  if (tracker === "invoice-ready") {
    return ["READY", "READY_TO_INVOICE", "SUBMITTED"].includes(row.invoiceStatus);
  }

  return true;
}

function hasActiveFilters(filters: WorkOrderFilters) {
  return Boolean(
    filters.viewId ||
      filters.tracker !== "all" ||
      filters.query ||
      filters.clientId ||
      filters.contractorId ||
      filters.coordinatorId ||
      filters.serviceType ||
      filters.city ||
      filters.stateCode ||
      filters.dueFrom ||
      filters.dueTo ||
      filters.assignment ||
      filters.queue ||
      typeof filters.hasPhotos === "boolean" ||
      filters.statuses.length > 0 ||
      filters.priorities.length > 0 ||
      filters.invoiceStatuses.length > 0 ||
      filters.bidStatuses.length > 0
  );
}

function hasDatabaseScopedFilters(filters: WorkOrderFilters) {
  return Boolean(
    filters.query ||
      filters.clientId ||
      filters.contractorId ||
      filters.coordinatorId ||
      filters.serviceType ||
      filters.city ||
      filters.stateCode ||
      filters.dueFrom ||
      filters.dueTo ||
      filters.assignment ||
      filters.queue ||
      typeof filters.hasPhotos === "boolean" ||
      filters.statuses.length > 0 ||
      filters.priorities.length > 0
  );
}

function isDueDateWithinRange(dueDate: string | null, dueFrom?: string, dueTo?: string) {
  if (!dueDate) {
    return false;
  }

  const date = new Date(dueDate);

  if (dueFrom) {
    const from = new Date(`${dueFrom}T00:00:00.000Z`);

    if (date.getTime() < from.getTime()) {
      return false;
    }
  }

  if (dueTo) {
    const to = new Date(`${dueTo}T23:59:59.999Z`);

    if (date.getTime() > to.getTime()) {
      return false;
    }
  }

  return true;
}

function isValidSortField(value: string | null): value is WorkOrderListSortField {
  if (!value) {
    return false;
  }

  return ["updatedAt", "dueDate", "priority", "status", "address", "orderNumber", "client", "contractor", "city", "photos", "history"].includes(value);
}

function isContractorAccess(accessContext: WorkOrderAccessContext) {
  return accessContext.roles.includes("CONTRACTOR");
}

function canViewNote(visibility: WorkOrderNoteVisibility, accessContext: WorkOrderAccessContext) {
  if (!isContractorAccess(accessContext)) {
    return true;
  }

  return visibility === "CONTRACTOR";
}

function compareWorkOrders(
  left: WorkOrderListItem,
  right: WorkOrderListItem,
  sortBy: WorkOrderListSortField,
  sortDir: WorkOrderSortDirection
) {
  const direction = sortDir === "asc" ? 1 : -1;
  let result = 0;

  switch (sortBy) {
    case "updatedAt":
      result = compareIsoAsc(left.updatedAt, right.updatedAt);
      break;
    case "dueDate":
      result = compareIsoAsc(left.dueDate, right.dueDate);
      break;
    case "priority":
      result = priorityRank[left.priority] - priorityRank[right.priority];
      break;
    case "status":
      result = left.status.localeCompare(right.status);
      break;
    case "address":
      result = left.address1.localeCompare(right.address1);
      break;
    case "orderNumber":
      result = left.orderNumber.localeCompare(right.orderNumber);
      break;
    case "client":
      result = left.clientName.localeCompare(right.clientName);
      break;
    case "contractor":
      result = left.contractorName.localeCompare(right.contractorName);
      break;
    case "city":
      result = left.city.localeCompare(right.city);
      break;
    case "photos":
      result = left.photoCount - right.photoCount;
      break;
    case "history":
      result = left.historyCount - right.historyCount;
      break;
    default:
      result = compareIsoAsc(left.dueDate, right.dueDate);
  }

  if (result !== 0) {
    return result * direction;
  }

  const dueWeight = compareDueState(left.dueState, right.dueState);

  if (dueWeight !== 0) {
    return dueWeight;
  }

  const priorityWeight = priorityRank[right.priority] - priorityRank[left.priority];

  if (priorityWeight !== 0) {
    return priorityWeight;
  }

  return compareIsoDesc(left.lastActivityAt, right.lastActivityAt);
}

function getDueState(dueDate: string | null) {
  if (!dueDate) {
    return "none";
  }

  const due = new Date(dueDate);
  const now = new Date();
  const dueDay = due.toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);

  if (due.getTime() < now.getTime()) {
    return "overdue";
  }

  if (dueDay === today) {
    return "today";
  }

  return "upcoming";
}

function compareDueState(left: DueState, right: DueState) {
  return dueStateRank[left] - dueStateRank[right];
}

function compareCreatedAtDesc<
  T extends {
    createdAt: string;
  }
>(left: T, right: T) {
  return compareIsoDesc(left.createdAt, right.createdAt);
}

function compareCreatedAtAsc<
  T extends {
    createdAt: string;
  }
>(left: T, right: T) {
  return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
}

function compareIsoDesc(left: string | null, right: string | null) {
  if (!left && !right) {
    return 0;
  }

  if (!left) {
    return 1;
  }

  if (!right) {
    return -1;
  }

  return new Date(right).getTime() - new Date(left).getTime();
}

function compareIsoAsc(left: string | null, right: string | null) {
  if (!left && !right) {
    return 0;
  }

  if (!left) {
    return 1;
  }

  if (!right) {
    return -1;
  }

  return new Date(left).getTime() - new Date(right).getTime();
}

const priorityRank: Record<WorkOrderPriority, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  RUSH: 3,
  EMERGENCY: 4
};

const dueStateRank: Record<DueState, number> = {
  overdue: 0,
  today: 1,
  upcoming: 2,
  none: 3
};
