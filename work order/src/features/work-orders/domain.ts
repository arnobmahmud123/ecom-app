import type { AppRole, PermissionCode } from "@/lib/rbac";

export const workOrderStatuses = [
  "IMPORTED",
  "IN_REVIEW",
  "CATEGORIZED",
  "READY_TO_ASSIGN",
  "ASSIGNED",
  "ACCEPTED",
  "IN_FIELD",
  "SUBMITTED",
  "REBID_REQUIRED",
  "REVISION_REQUIRED",
  "QC_REVIEW",
  "QC_APPROVED",
  "CLIENT_SUBMITTED",
  "COMPLETED",
  "CANCELLED",
  "ON_HOLD"
] as const;

export const workOrderPriorities = ["LOW", "MEDIUM", "HIGH", "RUSH", "EMERGENCY"] as const;

export const workOrderServiceTypes = [
  "INITIAL_SECURE",
  "DEBRIS_REMOVAL",
  "WINTERIZATION",
  "GRASS_CUT",
  "REPAIR",
  "RECURRING_MAINTENANCE",
  "INSPECTION",
  "QA_REVIEW",
  "OTHER"
] as const;

export const workOrderTrackerTabs = [
  "all",
  "completion",
  "new-contractor",
  "qc",
  "awaiting-client",
  "invoice-ready"
] as const;

export const workOrderBidStatuses = [
  "NO_BID",
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "REVISED",
  "READY",
  "NOT_REQUIRED"
] as const;

export const workOrderInvoiceStatuses = [
  "NOT_READY",
  "DRAFT",
  "READY",
  "READY_TO_INVOICE",
  "INVOICED",
  "SUBMITTED",
  "PARTIALLY_PAID",
  "PAID",
  "VOID"
] as const;

export const workOrderListSortFields = [
  "updatedAt",
  "dueDate",
  "priority",
  "status",
  "address",
  "orderNumber",
  "client",
  "contractor",
  "city",
  "photos",
  "history"
] as const;

export const workOrderSortDirections = ["asc", "desc"] as const;
export const workOrderPageSizeOptions = [25, 50, 100] as const;

export const workOrderAttachmentCategories = [
  "DOCUMENT",
  "INVOICE",
  "SCOPE",
  "BID",
  "QC",
  "REPORT",
  "IMPORT",
  "OTHER"
] as const;

export const workOrderNoteVisibilities = ["INTERNAL", "CLIENT", "CONTRACTOR"] as const;
export const workOrderTaskStatuses = ["OPEN", "IN_PROGRESS", "BLOCKED", "COMPLETE", "CANCELLED"] as const;
export const workOrderTaskPriorities = ["LOW", "MEDIUM", "HIGH"] as const;

export type WorkOrderStatus = (typeof workOrderStatuses)[number];
export type WorkOrderPriority = (typeof workOrderPriorities)[number];
export type WorkOrderServiceType = (typeof workOrderServiceTypes)[number];
export type WorkOrderTrackerTab = (typeof workOrderTrackerTabs)[number];
export type WorkOrderBidStatus = (typeof workOrderBidStatuses)[number];
export type WorkOrderInvoiceStatus = (typeof workOrderInvoiceStatuses)[number];
export type WorkOrderListSortField = (typeof workOrderListSortFields)[number];
export type WorkOrderSortDirection = (typeof workOrderSortDirections)[number];
export type WorkOrderAttachmentCategory = (typeof workOrderAttachmentCategories)[number];
export type WorkOrderNoteVisibility = (typeof workOrderNoteVisibilities)[number];
export type WorkOrderTaskStatus = (typeof workOrderTaskStatuses)[number];
export type WorkOrderTaskPriority = (typeof workOrderTaskPriorities)[number];

type TransitionRule = {
  from: readonly WorkOrderStatus[];
  to: WorkOrderStatus;
  label: string;
  description: string;
  requiredAnyPermissions?: readonly PermissionCode[];
  requiredAnyRoles?: readonly AppRole[];
  reasonRequired?: boolean;
};

export type WorkOrderTransition = Omit<TransitionRule, "from"> & {
  from: WorkOrderStatus;
};

export type WorkOrderAccessContext = {
  roles: readonly string[];
  permissions: readonly string[];
  contractorId?: string | null;
};

const transitionRules: TransitionRule[] = [
  {
    from: ["IMPORTED"],
    to: "IN_REVIEW",
    label: "Start review",
    description: "Processor validates imported intake and categorizes scope.",
    requiredAnyPermissions: ["work-orders.update"]
  },
  {
    from: ["IN_REVIEW"],
    to: "CATEGORIZED",
    label: "Categorize order",
    description: "Classification complete and ready for coordinator handoff.",
    requiredAnyPermissions: ["work-orders.update"]
  },
  {
    from: ["CATEGORIZED", "IMPORTED", "IN_REVIEW"],
    to: "READY_TO_ASSIGN",
    label: "Ready for assignment",
    description: "Processor confirms the order is dispatch-ready.",
    requiredAnyPermissions: ["work-orders.update"]
  },
  {
    from: ["READY_TO_ASSIGN", "REBID_REQUIRED", "REVISION_REQUIRED", "ON_HOLD"],
    to: "ASSIGNED",
    label: "Assign contractor",
    description: "Coordinator dispatches or re-dispatches the order.",
    requiredAnyPermissions: ["work-orders.assign"]
  },
  {
    from: ["ASSIGNED"],
    to: "ACCEPTED",
    label: "Contractor accepted",
    description: "Vendor accepts the work order and commits to due date.",
    requiredAnyPermissions: ["portal.work-orders.transition"],
    requiredAnyRoles: ["CONTRACTOR"]
  },
  {
    from: ["ACCEPTED"],
    to: "IN_FIELD",
    label: "Dispatch in field",
    description: "Contractor marks the order as actively underway.",
    requiredAnyPermissions: ["portal.work-orders.transition"],
    requiredAnyRoles: ["CONTRACTOR"]
  },
  {
    from: ["IN_FIELD", "REVISION_REQUIRED"],
    to: "SUBMITTED",
    label: "Submit field package",
    description: "Contractor submits completion package, notes, and required photos.",
    requiredAnyPermissions: ["portal.work-orders.transition"],
    requiredAnyRoles: ["CONTRACTOR"]
  },
  {
    from: ["SUBMITTED"],
    to: "QC_REVIEW",
    label: "Send to QC",
    description: "Processor moves contractor package into QC review.",
    requiredAnyPermissions: ["work-orders.update", "qc.review"]
  },
  {
    from: ["SUBMITTED", "QC_REVIEW"],
    to: "REVISION_REQUIRED",
    label: "Request revision",
    description: "Processor or QC flags missing items and returns the order to contractor.",
    requiredAnyPermissions: ["work-orders.update", "qc.review"],
    reasonRequired: true
  },
  {
    from: ["ASSIGNED", "SUBMITTED", "QC_REVIEW"],
    to: "REBID_REQUIRED",
    label: "Request rebid",
    description: "Bid threshold or scope change requires revised pricing.",
    requiredAnyPermissions: ["work-orders.update", "bids.manage"],
    reasonRequired: true
  },
  {
    from: ["QC_REVIEW", "SUBMITTED"],
    to: "QC_APPROVED",
    label: "Approve QC",
    description: "QC package is complete and approved for client delivery.",
    requiredAnyPermissions: ["qc.review"]
  },
  {
    from: ["QC_APPROVED"],
    to: "CLIENT_SUBMITTED",
    label: "Submit to client",
    description: "Processor or client-facing MCS sends final package to the client.",
    requiredAnyPermissions: ["work-orders.update"]
  },
  {
    from: ["CLIENT_SUBMITTED", "QC_APPROVED"],
    to: "COMPLETED",
    label: "Mark completed",
    description: "Operational completion confirmed and order closed.",
    requiredAnyPermissions: ["work-orders.update", "accounting.manage"]
  },
  {
    from: ["IMPORTED", "IN_REVIEW", "CATEGORIZED", "READY_TO_ASSIGN", "ASSIGNED", "ACCEPTED", "IN_FIELD", "SUBMITTED", "REBID_REQUIRED", "REVISION_REQUIRED", "QC_REVIEW", "QC_APPROVED", "CLIENT_SUBMITTED"],
    to: "ON_HOLD",
    label: "Put on hold",
    description: "Temporarily hold work due to blocker, escalation, or client instruction.",
    requiredAnyPermissions: ["work-orders.update", "work-orders.assign"],
    reasonRequired: true
  },
  {
    from: ["IMPORTED", "IN_REVIEW", "CATEGORIZED", "READY_TO_ASSIGN", "ASSIGNED", "ACCEPTED", "IN_FIELD", "SUBMITTED", "REBID_REQUIRED", "REVISION_REQUIRED", "QC_REVIEW", "QC_APPROVED", "CLIENT_SUBMITTED", "ON_HOLD"],
    to: "CANCELLED",
    label: "Cancel order",
    description: "Client or internal operations cancelled the work order.",
    requiredAnyPermissions: ["work-orders.update"],
    reasonRequired: true
  }
];

const defaultTerminalStatuses: WorkOrderStatus[] = ["COMPLETED", "CANCELLED"];

export type WorkOrderFilters = {
  viewId?: string;
  tracker: WorkOrderTrackerTab;
  page: number;
  pageSize: (typeof workOrderPageSizeOptions)[number];
  sortBy: WorkOrderListSortField;
  sortDir: WorkOrderSortDirection;
  query?: string;
  statuses: WorkOrderStatus[];
  priorities: WorkOrderPriority[];
  clientId?: string;
  contractorId?: string;
  coordinatorId?: string;
  serviceType?: WorkOrderServiceType;
  city?: string;
  stateCode?: string;
  dueFrom?: string;
  dueTo?: string;
  assignment?: "assigned" | "unassigned";
  queue?: "open" | "attention" | "completed";
  invoiceStatuses: WorkOrderInvoiceStatus[];
  bidStatuses: WorkOrderBidStatus[];
  hasPhotos?: boolean;
};

export function createEmptyWorkOrderFilters(): WorkOrderFilters {
  return {
    tracker: "all",
    page: 1,
    pageSize: 25,
    sortBy: "dueDate",
    sortDir: "asc",
    statuses: [],
    priorities: [],
    invoiceStatuses: [],
    bidStatuses: []
  };
}

export function isWorkOrderStatus(value: string): value is WorkOrderStatus {
  return workOrderStatuses.includes(value as WorkOrderStatus);
}

export function isWorkOrderPriority(value: string): value is WorkOrderPriority {
  return workOrderPriorities.includes(value as WorkOrderPriority);
}

export function isWorkOrderServiceType(value: string): value is WorkOrderServiceType {
  return workOrderServiceTypes.includes(value as WorkOrderServiceType);
}

export function isWorkOrderTrackerTab(value: string): value is WorkOrderTrackerTab {
  return workOrderTrackerTabs.includes(value as WorkOrderTrackerTab);
}

export function isWorkOrderBidStatus(value: string): value is WorkOrderBidStatus {
  return workOrderBidStatuses.includes(value as WorkOrderBidStatus);
}

export function isWorkOrderInvoiceStatus(value: string): value is WorkOrderInvoiceStatus {
  return workOrderInvoiceStatuses.includes(value as WorkOrderInvoiceStatus);
}

export function isWorkOrderListSortField(value: string): value is WorkOrderListSortField {
  return workOrderListSortFields.includes(value as WorkOrderListSortField);
}

export function isWorkOrderSortDirection(value: string): value is WorkOrderSortDirection {
  return workOrderSortDirections.includes(value as WorkOrderSortDirection);
}

export function isWorkOrderAttachmentCategory(value: string): value is WorkOrderAttachmentCategory {
  return workOrderAttachmentCategories.includes(value as WorkOrderAttachmentCategory);
}

export function isWorkOrderNoteVisibility(value: string): value is WorkOrderNoteVisibility {
  return workOrderNoteVisibilities.includes(value as WorkOrderNoteVisibility);
}

export function parseWorkOrderFilters(
  raw: Record<string, string | string[] | undefined>
): WorkOrderFilters {
  const trackerValue = getSingle(raw.tracker)?.trim();
  const viewId = getSingle(raw.view)?.trim();
  const query = getSingle(raw.q)?.trim();
  const statuses = splitCsv(raw.status).filter(isWorkOrderStatus);
  const priorities = splitCsv(raw.priority).filter(isWorkOrderPriority);
  const invoiceStatuses = splitCsv(raw.invoice).filter(isWorkOrderInvoiceStatus);
  const bidStatuses = splitCsv(raw.bid).filter(isWorkOrderBidStatus);
  const clientId = getSingle(raw.client)?.trim();
  const contractorId = getSingle(raw.contractor)?.trim();
  const coordinatorId = getSingle(raw.coordinator)?.trim();
  const serviceTypeValue = getSingle(raw.service)?.trim();
  const city = getSingle(raw.city)?.trim();
  const stateCode = getSingle(raw.state)?.trim();
  const dueFrom = getSingle(raw.dueFrom)?.trim();
  const dueTo = getSingle(raw.dueTo)?.trim();
  const assignmentValue = getSingle(raw.assignment)?.trim();
  const queueValue = getSingle(raw.queue)?.trim();
  const sortByValue = getSingle(raw.sortBy)?.trim();
  const sortDirValue = getSingle(raw.sortDir)?.trim();
  const page = normalizePageNumber(getSingle(raw.page));
  const pageSize = normalizePageSize(getSingle(raw.pageSize));
  const hasPhotos = parseBoolean(getSingle(raw.hasPhotos));

  return {
    viewId: viewId ? viewId : undefined,
    tracker: trackerValue && isWorkOrderTrackerTab(trackerValue) ? trackerValue : "all",
    page,
    pageSize,
    sortBy: sortByValue && isWorkOrderListSortField(sortByValue) ? sortByValue : "dueDate",
    sortDir: sortDirValue && isWorkOrderSortDirection(sortDirValue) ? sortDirValue : "asc",
    query: query ? query : undefined,
    statuses,
    priorities,
    invoiceStatuses,
    bidStatuses,
    clientId: clientId ? clientId : undefined,
    contractorId: contractorId ? contractorId : undefined,
    coordinatorId: coordinatorId ? coordinatorId : undefined,
    serviceType: serviceTypeValue && isWorkOrderServiceType(serviceTypeValue) ? serviceTypeValue : undefined,
    city: city ? city : undefined,
    stateCode: stateCode ? stateCode.toUpperCase() : undefined,
    dueFrom: dueFrom ? dueFrom : undefined,
    dueTo: dueTo ? dueTo : undefined,
    assignment:
      assignmentValue === "assigned" || assignmentValue === "unassigned"
        ? assignmentValue
        : undefined,
    queue:
      queueValue === "open" || queueValue === "attention" || queueValue === "completed"
        ? queueValue
        : undefined,
    hasPhotos
  };
}

export function serializeWorkOrderFilters(filters: WorkOrderFilters) {
  const params = new URLSearchParams();

  if (filters.viewId) {
    params.set("view", filters.viewId);
  }

  if (filters.tracker !== "all") {
    params.set("tracker", filters.tracker);
  }

  if (filters.page > 1) {
    params.set("page", String(filters.page));
  }

  if (filters.pageSize !== 25) {
    params.set("pageSize", String(filters.pageSize));
  }

  if (filters.sortBy !== "dueDate") {
    params.set("sortBy", filters.sortBy);
  }

  if (filters.sortDir !== "asc") {
    params.set("sortDir", filters.sortDir);
  }

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (filters.statuses.length > 0) {
    params.set("status", filters.statuses.join(","));
  }

  if (filters.priorities.length > 0) {
    params.set("priority", filters.priorities.join(","));
  }

  if (filters.invoiceStatuses.length > 0) {
    params.set("invoice", filters.invoiceStatuses.join(","));
  }

  if (filters.bidStatuses.length > 0) {
    params.set("bid", filters.bidStatuses.join(","));
  }

  if (filters.clientId) {
    params.set("client", filters.clientId);
  }

  if (filters.contractorId) {
    params.set("contractor", filters.contractorId);
  }

  if (filters.coordinatorId) {
    params.set("coordinator", filters.coordinatorId);
  }

  if (filters.serviceType) {
    params.set("service", filters.serviceType);
  }

  if (filters.city) {
    params.set("city", filters.city);
  }

  if (filters.stateCode) {
    params.set("state", filters.stateCode);
  }

  if (filters.dueFrom) {
    params.set("dueFrom", filters.dueFrom);
  }

  if (filters.dueTo) {
    params.set("dueTo", filters.dueTo);
  }

  if (filters.assignment) {
    params.set("assignment", filters.assignment);
  }

  if (filters.queue) {
    params.set("queue", filters.queue);
  }

  if (typeof filters.hasPhotos === "boolean") {
    params.set("hasPhotos", String(filters.hasPhotos));
  }

  return params.toString();
}

export function toggleListFilter<T extends string>(values: readonly T[], value: T) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export function isOpenWorkOrder(status: WorkOrderStatus) {
  return !defaultTerminalStatuses.includes(status);
}

export function isAttentionWorkOrder(status: WorkOrderStatus) {
  return ["REBID_REQUIRED", "REVISION_REQUIRED", "QC_REVIEW", "READY_TO_ASSIGN", "ON_HOLD"].includes(status);
}

export function getAvailableTransitions(
  currentStatus: WorkOrderStatus,
  accessContext: WorkOrderAccessContext
) {
  return transitionRules
    .filter((rule) => rule.from.includes(currentStatus))
    .filter((rule) => canExecuteTransition(rule, accessContext))
    .map((rule) => ({
      from: currentStatus,
      to: rule.to,
      label: rule.label,
      description: rule.description,
      requiredAnyPermissions: rule.requiredAnyPermissions,
      requiredAnyRoles: rule.requiredAnyRoles,
      reasonRequired: rule.reasonRequired
    })) satisfies WorkOrderTransition[];
}

export function getTransitionDefinition(
  fromStatus: WorkOrderStatus,
  toStatus: WorkOrderStatus
) {
  const rule = transitionRules.find(
    (entry) => entry.to === toStatus && entry.from.includes(fromStatus)
  );

  if (!rule) {
    return null;
  }

  return {
    from: fromStatus,
    to: rule.to,
    label: rule.label,
    description: rule.description,
    requiredAnyPermissions: rule.requiredAnyPermissions,
    requiredAnyRoles: rule.requiredAnyRoles,
    reasonRequired: rule.reasonRequired
  } satisfies WorkOrderTransition;
}

export function canTransitionWorkOrder(
  fromStatus: WorkOrderStatus,
  toStatus: WorkOrderStatus,
  accessContext: WorkOrderAccessContext
) {
  const transition = getTransitionDefinition(fromStatus, toStatus);

  if (!transition) {
    return false;
  }

  return canExecuteTransition(transition, accessContext);
}

function canExecuteTransition(
  rule: Pick<TransitionRule, "requiredAnyPermissions" | "requiredAnyRoles">,
  accessContext: WorkOrderAccessContext
) {
  if (
    rule.requiredAnyPermissions &&
    !rule.requiredAnyPermissions.some((permission) =>
      accessContext.permissions.includes(permission)
    )
  ) {
    return false;
  }

  if (
    rule.requiredAnyRoles &&
    !rule.requiredAnyRoles.some((role) => accessContext.roles.includes(role))
  ) {
    return false;
  }

  return true;
}

function splitCsv(value: string | string[] | undefined) {
  const raw = getSingle(value);

  if (!raw) {
    return [];
  }

  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getSingle(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function normalizePageNumber(value: string | undefined) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }

  return Math.floor(parsed);
}

function normalizePageSize(value: string | undefined): (typeof workOrderPageSizeOptions)[number] {
  const parsed = Number(value);

  if (workOrderPageSizeOptions.includes(parsed as (typeof workOrderPageSizeOptions)[number])) {
    return parsed as (typeof workOrderPageSizeOptions)[number];
  }

  return 25;
}

function parseBoolean(value: string | undefined) {
  if (value === "true" || value === "1" || value === "yes") {
    return true;
  }

  if (value === "false" || value === "0" || value === "no") {
    return false;
  }

  return undefined;
}
