import type {
  WorkOrderBidStatus,
  WorkOrderInvoiceStatus,
  WorkOrderListSortField,
  WorkOrderPriority,
  WorkOrderServiceType,
  WorkOrderSortDirection,
  WorkOrderStatus,
  WorkOrderTrackerTab
} from "@/features/work-orders/domain";

type SavedViewAssignment = "assigned" | "unassigned";
type SavedViewQueue = "open" | "attention" | "completed";

export type DemoWorkOrderSavedView = {
  id: string;
  userId?: string;
  name: string;
  description?: string;
  isSystem: boolean;
  isShared: boolean;
  tracker?: WorkOrderTrackerTab;
  query?: string;
  statuses?: WorkOrderStatus[];
  priorities?: WorkOrderPriority[];
  clientId?: string;
  contractorId?: string;
  coordinatorId?: string;
  serviceType?: WorkOrderServiceType;
  city?: string;
  stateCode?: string;
  dueFrom?: string;
  dueTo?: string;
  assignment?: SavedViewAssignment;
  queue?: SavedViewQueue;
  invoiceStatuses?: WorkOrderInvoiceStatus[];
  bidStatuses?: WorkOrderBidStatus[];
  hasPhotos?: boolean;
  sortBy?: WorkOrderListSortField;
  sortDir?: WorkOrderSortDirection;
  pageSize?: 25 | 50 | 100;
  columns: string[];
};

export const defaultWorkOrderQueueColumns = [
  "selection",
  "actions",
  "address",
  "orderNumber",
  "serviceType",
  "photos",
  "history",
  "city",
  "client",
  "contractor",
  "coordinator",
  "dueDate",
  "reference",
  "state",
  "priority",
  "status",
  "bidStatus",
  "invoiceStatus",
  "updatedAt"
] as const;

export const demoWorkOrderSavedViews: DemoWorkOrderSavedView[] = [
  {
    id: "wov_all_ops",
    name: "All Ops Queue",
    description: "Default national queue for dispatch and lifecycle tracking.",
    isSystem: true,
    isShared: true,
    tracker: "all",
    sortBy: "dueDate",
    sortDir: "asc",
    pageSize: 25,
    columns: [...defaultWorkOrderQueueColumns]
  },
  {
    id: "wov_completion",
    name: "Completion Tracker",
    description: "Orders in field, submitted, QC, or client-delivery stages.",
    isSystem: true,
    isShared: true,
    tracker: "completion",
    statuses: ["ASSIGNED", "ACCEPTED", "IN_FIELD", "SUBMITTED", "QC_REVIEW", "QC_APPROVED", "CLIENT_SUBMITTED"],
    sortBy: "dueDate",
    sortDir: "asc",
    pageSize: 50,
    columns: [...defaultWorkOrderQueueColumns]
  },
  {
    id: "wov_new_contractor",
    name: "New Contractor Tracker",
    description: "Unassigned or newly dispatched work that needs vendor coverage attention.",
    isSystem: true,
    isShared: true,
    tracker: "new-contractor",
    assignment: "unassigned",
    statuses: ["READY_TO_ASSIGN", "ASSIGNED", "ON_HOLD"],
    sortBy: "priority",
    sortDir: "desc",
    pageSize: 25,
    columns: [...defaultWorkOrderQueueColumns]
  },
  {
    id: "wov_qc",
    name: "QC Queue",
    description: "Field packages ready for processor and QC review.",
    isSystem: true,
    isShared: true,
    tracker: "qc",
    statuses: ["QC_REVIEW", "SUBMITTED", "REVISION_REQUIRED"],
    queue: "attention",
    sortBy: "updatedAt",
    sortDir: "desc",
    pageSize: 25,
    columns: [...defaultWorkOrderQueueColumns]
  },
  {
    id: "wov_awaiting_client",
    name: "Awaiting Client",
    description: "Orders already packaged and waiting on client acknowledgment or approval.",
    isSystem: true,
    isShared: true,
    tracker: "awaiting-client",
    statuses: ["CLIENT_SUBMITTED", "QC_APPROVED"],
    bidStatuses: ["READY", "SUBMITTED", "APPROVED"],
    sortBy: "updatedAt",
    sortDir: "desc",
    pageSize: 25,
    columns: [...defaultWorkOrderQueueColumns]
  },
  {
    id: "wov_invoice_ready",
    name: "Invoice Ready",
    description: "Accounting-ready work with payable and receivable checkpoints complete.",
    isSystem: true,
    isShared: true,
    tracker: "invoice-ready",
    invoiceStatuses: ["READY", "READY_TO_INVOICE", "SUBMITTED"],
    sortBy: "updatedAt",
    sortDir: "desc",
    pageSize: 25,
    columns: [...defaultWorkOrderQueueColumns]
  },
  {
    id: "wov_casey_rush",
    userId: "usr_coordinator_demo",
    name: "Casey Rush Dispatch",
    description: "Coordinator view for rush and emergency assignments needing fast dispatch.",
    isSystem: false,
    isShared: false,
    priorities: ["EMERGENCY", "RUSH", "HIGH"],
    coordinatorId: "usr_coordinator_demo",
    assignment: "assigned",
    sortBy: "priority",
    sortDir: "desc",
    pageSize: 25,
    columns: [...defaultWorkOrderQueueColumns]
  }
];
