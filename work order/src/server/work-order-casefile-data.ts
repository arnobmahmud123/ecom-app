const dollars = (value: number) => Math.round(value * 100);

type ServiceType =
  | "INITIAL_SECURE"
  | "DEBRIS_REMOVAL"
  | "WINTERIZATION"
  | "GRASS_CUT"
  | "REPAIR"
  | "RECURRING_MAINTENANCE"
  | "INSPECTION"
  | "QA_REVIEW"
  | "OTHER";

type WorkOrderStatus =
  | "IMPORTED"
  | "IN_REVIEW"
  | "CATEGORIZED"
  | "READY_TO_ASSIGN"
  | "ASSIGNED"
  | "ACCEPTED"
  | "IN_FIELD"
  | "SUBMITTED"
  | "REBID_REQUIRED"
  | "REVISION_REQUIRED"
  | "QC_REVIEW"
  | "QC_APPROVED"
  | "CLIENT_SUBMITTED"
  | "COMPLETED"
  | "CANCELLED"
  | "ON_HOLD";

type AttachmentCategory = "DOCUMENT" | "INVOICE" | "SCOPE" | "BID" | "QC" | "REPORT" | "IMPORT" | "OTHER";
type NoteVisibility = "INTERNAL" | "CLIENT" | "CONTRACTOR";
type MediaStage = "BEFORE" | "DURING" | "AFTER";
type WorkOrderServiceStatus = "PENDING" | "IN_PROGRESS" | "COMPLETE" | "BLOCKED" | "QC_FLAGGED" | "SKIPPED";
type WorkOrderCompletionState = "NOT_STARTED" | "PARTIAL" | "COMPLETE" | "NEEDS_REVISION";
type WorkOrderTaskStatus = "OPEN" | "IN_PROGRESS" | "BLOCKED" | "COMPLETE" | "CANCELLED";
type WorkOrderTaskPriority = "LOW" | "MEDIUM" | "HIGH";
type ClientSyncType =
  | "STATUS_UPDATE"
  | "PHOTO_PACKET"
  | "BID_SUBMISSION"
  | "INVOICE_SUBMISSION"
  | "RESULT_EXPORT"
  | "MANUAL_RESUBMIT";
type ClientSyncStatus = "QUEUED" | "PROCESSING" | "SUCCEEDED" | "FAILED";
type InvoiceStatus = "DRAFT" | "READY" | "SUBMITTED" | "PARTIALLY_PAID" | "PAID" | "VOID";

export type DemoServiceMeasurement = {
  label: string;
  value: string;
  unit?: string;
};

export type DemoServiceResultField = {
  label: string;
  value: string;
  tone?: "default" | "success" | "warning" | "danger";
};

export type DemoServicePhotoRequirement = {
  id: string;
  stage: MediaStage;
  label: string;
  required: boolean;
  minCount: number;
  sortOrder: number;
};

export type DemoWorkOrderService = {
  id: string;
  workOrderId: string;
  serviceType: ServiceType;
  serviceName: string;
  instructions?: string;
  measurements: DemoServiceMeasurement[];
  quantity?: number;
  unit?: string;
  notes?: string;
  status: WorkOrderServiceStatus;
  bidAmountCents?: number;
  clientAmountCents?: number;
  contractorAmountCents?: number;
  completionState: WorkOrderCompletionState;
  officeResults: DemoServiceResultField[];
  fieldResults: DemoServiceResultField[];
  requiredPhotoChecklist: DemoServicePhotoRequirement[];
  sortOrder: number;
};

export type DemoWorkOrderTask = {
  id: string;
  workOrderId: string;
  createdById: string;
  assignedToId?: string;
  title: string;
  description?: string;
  status: WorkOrderTaskStatus;
  priority: WorkOrderTaskPriority;
  dueAt?: string;
  completedAt?: string;
  createdAt: string;
};

export type DemoWorkOrderDocument = {
  id: string;
  workOrderId: string;
  serviceId?: string;
  uploadedById: string;
  category: AttachmentCategory;
  visibility: NoteVisibility;
  label?: string;
  fileName: string;
  fileKey: string;
  fileType?: string;
  fileSize?: number;
  createdAt: string;
};

export type DemoClientSyncLog = {
  id: string;
  workOrderId: string;
  initiatedById?: string;
  type: ClientSyncType;
  status: ClientSyncStatus;
  requestSummary?: Record<string, unknown>;
  responseSummary?: Record<string, unknown>;
  exportReference?: string;
  attemptedAt: string;
  completedAt?: string;
  errorSummary?: string;
};

export type DemoPropertyHistoryEvent = {
  id: string;
  workOrderId?: string;
  propertyReference: string;
  referenceNumber?: string;
  eventType: string;
  serviceType?: ServiceType;
  status?: WorkOrderStatus;
  contractorId?: string;
  summary: string;
  note?: string;
  createdAt: string;
};

export type DemoInvoice = {
  id: string;
  workOrderId: string;
  clientId: string;
  createdById?: string;
  invoiceNumber?: string;
  status: InvoiceStatus;
  subtotalCents: number;
  feesCents: number;
  deductionAmountCents: number;
  totalCents: number;
  notes?: string;
  submittedAt?: string;
  dueAt?: string;
  paidAt?: string;
};

export type DemoPropertyProfile = {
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

export const demoWorkOrderServices: DemoWorkOrderService[] = [
  {
    id: "svc_1001_secure",
    workOrderId: "wo_1001_demo",
    serviceType: "INITIAL_SECURE",
    serviceName: "Initial secure and access control",
    instructions: "Secure the rear entry, confirm lock integrity, post vacancy notice, and verify all points of access.",
    measurements: [
      { label: "Openings to secure", value: "2" },
      { label: "Locks to verify", value: "3" }
    ],
    quantity: 1,
    unit: "visit",
    notes: "Atlas requires address, front, rear, and notice placement photos before submit.",
    status: "IN_PROGRESS",
    bidAmountCents: dollars(450),
    clientAmountCents: dollars(450),
    contractorAmountCents: dollars(280),
    completionState: "PARTIAL",
    officeResults: [
      { label: "Import categorization", value: "Validated against Atlas initial secure rule", tone: "success" },
      { label: "Bid threshold", value: "Within standard client allowance", tone: "success" },
      { label: "Access code check", value: "Pending field confirmation", tone: "warning" }
    ],
    fieldResults: [
      { label: "Arrival ETA", value: "Mar 18, 2026 10:30 AM", tone: "default" },
      { label: "Rear entry condition", value: "Reported unsecured by processor intake", tone: "warning" },
      { label: "Vacancy posting", value: "Not started", tone: "warning" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1001_secure_req_1", stage: "BEFORE", label: "Front elevation", required: true, minCount: 1, sortOrder: 0 },
      { id: "svc_1001_secure_req_2", stage: "BEFORE", label: "Rear entry condition", required: true, minCount: 1, sortOrder: 1 },
      { id: "svc_1001_secure_req_3", stage: "AFTER", label: "Lock change close-up", required: true, minCount: 1, sortOrder: 2 },
      { id: "svc_1001_secure_req_4", stage: "AFTER", label: "Vacancy notice placement", required: true, minCount: 1, sortOrder: 3 }
    ],
    sortOrder: 0
  },
  {
    id: "svc_1001_boarding",
    workOrderId: "wo_1001_demo",
    serviceType: "REPAIR",
    serviceName: "Supplemental boarding and debris haul",
    instructions: "If interior access confirms broken glazing and debris, capture dimensions and supplement separately.",
    measurements: [
      { label: "Broken windows", value: "2", unit: "ea" },
      { label: "Estimated debris volume", value: "10", unit: "yd3" }
    ],
    quantity: 1,
    unit: "supplement",
    notes: "This service is contingent on client approval of the submitted supplement.",
    status: "PENDING",
    bidAmountCents: dollars(910),
    clientAmountCents: dollars(910),
    contractorAmountCents: dollars(610),
    completionState: "NOT_STARTED",
    officeResults: [
      { label: "Supplement review", value: "Approved internally", tone: "success" },
      { label: "Client approval", value: "Awaiting Atlas response", tone: "warning" }
    ],
    fieldResults: [
      { label: "Boarding started", value: "Not authorized yet", tone: "warning" },
      { label: "Dump manifest", value: "Not collected", tone: "default" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1001_board_req_1", stage: "BEFORE", label: "Broken window overview", required: true, minCount: 2, sortOrder: 0 },
      { id: "svc_1001_board_req_2", stage: "AFTER", label: "Boarded window close-up", required: true, minCount: 2, sortOrder: 1 },
      { id: "svc_1001_board_req_3", stage: "AFTER", label: "Interior debris completion", required: true, minCount: 3, sortOrder: 2 }
    ],
    sortOrder: 1
  },
  {
    id: "svc_1002_debris",
    workOrderId: "wo_1002_demo",
    serviceType: "DEBRIS_REMOVAL",
    serviceName: "Exterior debris removal",
    instructions: "Remove front and rear debris piles, document pile size before and after, and separate dump fees.",
    measurements: [
      { label: "Pile count", value: "3" },
      { label: "Estimated haul runs", value: "2" }
    ],
    quantity: 1,
    unit: "job",
    notes: "Processor rejected the first bid because dump fees were not separated cleanly.",
    status: "QC_FLAGGED",
    bidAmountCents: dollars(840),
    clientAmountCents: dollars(650),
    contractorAmountCents: dollars(410),
    completionState: "NEEDS_REVISION",
    officeResults: [
      { label: "Rebid request", value: "Open", tone: "danger" },
      { label: "Line-item audit", value: "Dump fees now separated", tone: "success" }
    ],
    fieldResults: [
      { label: "Before photos", value: "Received", tone: "success" },
      { label: "Dump manifests", value: "Pending upload", tone: "warning" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1002_req_1", stage: "BEFORE", label: "Front debris pile", required: true, minCount: 2, sortOrder: 0 },
      { id: "svc_1002_req_2", stage: "AFTER", label: "Cleared front yard", required: true, minCount: 1, sortOrder: 1 },
      { id: "svc_1002_req_3", stage: "AFTER", label: "Dumpster receipt or manifest", required: true, minCount: 1, sortOrder: 2 }
    ],
    sortOrder: 0
  },
  {
    id: "svc_1003_winterize",
    workOrderId: "wo_1003_demo",
    serviceType: "WINTERIZATION",
    serviceName: "Winterize plumbing system",
    instructions: "Shut down water source, tag fixtures, and upload utility stickers and antifreeze evidence.",
    measurements: [
      { label: "Fixtures winterized", value: "5" },
      { label: "Water heaters tagged", value: "1" }
    ],
    quantity: 1,
    unit: "job",
    notes: "Condo HOA requires shutoff verification in the shared utility closet.",
    status: "COMPLETE",
    bidAmountCents: dollars(720),
    clientAmountCents: dollars(720),
    contractorAmountCents: dollars(460),
    completionState: "COMPLETE",
    officeResults: [
      { label: "Scope review", value: "Completed by processor", tone: "success" },
      { label: "QC gate", value: "Awaiting final utility label confirmation", tone: "warning" }
    ],
    fieldResults: [
      { label: "Water shutoff", value: "Confirmed and tagged", tone: "success" },
      { label: "Antifreeze evidence", value: "Uploaded", tone: "success" },
      { label: "Utility label", value: "One sticker still under review", tone: "warning" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1003_req_1", stage: "BEFORE", label: "Main utility closet", required: true, minCount: 1, sortOrder: 0 },
      { id: "svc_1003_req_2", stage: "DURING", label: "Fixture tagging", required: true, minCount: 2, sortOrder: 1 },
      { id: "svc_1003_req_3", stage: "AFTER", label: "Final winterization set", required: true, minCount: 3, sortOrder: 2 }
    ],
    sortOrder: 0
  },
  {
    id: "svc_1003_hoa",
    workOrderId: "wo_1003_demo",
    serviceType: "INSPECTION",
    serviceName: "HOA utility verification",
    instructions: "Document shared shutoff location and confirm HOA utility notes for client packet.",
    measurements: [
      { label: "Shared shutoff points", value: "1" }
    ],
    quantity: 1,
    unit: "inspection",
    notes: "This item is documentation-only but required for Horizon condo standards.",
    status: "COMPLETE",
    clientAmountCents: dollars(120),
    contractorAmountCents: dollars(60),
    completionState: "COMPLETE",
    officeResults: [
      { label: "HOA standard", value: "Required support document attached", tone: "success" }
    ],
    fieldResults: [
      { label: "Closet photo", value: "Uploaded", tone: "success" },
      { label: "HOA notes", value: "Captured in contractor notes", tone: "success" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1003_hoa_req_1", stage: "BEFORE", label: "Shared utility closet", required: true, minCount: 1, sortOrder: 0 },
      { id: "svc_1003_hoa_req_2", stage: "AFTER", label: "HOA shutoff tag close-up", required: true, minCount: 1, sortOrder: 1 }
    ],
    sortOrder: 1
  },
  {
    id: "svc_1005_board",
    workOrderId: "wo_1005_demo",
    serviceType: "REPAIR",
    serviceName: "Emergency rear board-up",
    instructions: "Board the broken rear window, confirm fastener count, and provide revision close-ups.",
    measurements: [
      { label: "Boarded openings", value: "1" }
    ],
    quantity: 1,
    unit: "repair",
    notes: "Revision request is specifically for street-view completion and close-up repair documentation.",
    status: "QC_FLAGGED",
    bidAmountCents: dollars(1050),
    clientAmountCents: dollars(1050),
    contractorAmountCents: dollars(760),
    completionState: "NEEDS_REVISION",
    officeResults: [
      { label: "Emergency dispatch", value: "Completed in SLA", tone: "success" },
      { label: "Revision cause", value: "Missing close-up repair photo", tone: "danger" }
    ],
    fieldResults: [
      { label: "Board-up", value: "Completed", tone: "success" },
      { label: "Street-view completion", value: "Missing", tone: "danger" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1005_req_1", stage: "BEFORE", label: "Broken rear window", required: true, minCount: 1, sortOrder: 0 },
      { id: "svc_1005_req_2", stage: "AFTER", label: "Boarded window close-up", required: true, minCount: 1, sortOrder: 1 },
      { id: "svc_1005_req_3", stage: "AFTER", label: "Street-view completion", required: true, minCount: 1, sortOrder: 2 }
    ],
    sortOrder: 0
  },
  {
    id: "svc_1006_lawn",
    workOrderId: "wo_1006_demo",
    serviceType: "GRASS_CUT",
    serviceName: "Routine lawn maintenance",
    instructions: "Cut, edge, bag clippings, and confirm front and rear completion set.",
    measurements: [
      { label: "Lot size", value: "0.22", unit: "ac" },
      { label: "Grass height before", value: "11", unit: "in" }
    ],
    quantity: 1,
    unit: "service",
    notes: "Recurring order with stable pricing.",
    status: "COMPLETE",
    clientAmountCents: dollars(120),
    contractorAmountCents: dollars(85),
    completionState: "COMPLETE",
    officeResults: [
      { label: "Recurring schedule", value: "On cadence", tone: "success" }
    ],
    fieldResults: [
      { label: "Front lawn", value: "Completed", tone: "success" },
      { label: "Rear lawn", value: "Completed", tone: "success" }
    ],
    requiredPhotoChecklist: [
      { id: "svc_1006_req_1", stage: "BEFORE", label: "Front lawn before", required: true, minCount: 1, sortOrder: 0 },
      { id: "svc_1006_req_2", stage: "AFTER", label: "Front lawn after", required: true, minCount: 1, sortOrder: 1 },
      { id: "svc_1006_req_3", stage: "AFTER", label: "Rear lawn after", required: true, minCount: 1, sortOrder: 2 }
    ],
    sortOrder: 0
  }
];

export const demoWorkOrderTasks: DemoWorkOrderTask[] = [
  {
    id: "task_1001_1",
    workOrderId: "wo_1001_demo",
    createdById: "usr_coordinator_demo",
    assignedToId: "usr_processor_demo",
    title: "Validate supplement scope after first field contact",
    description: "Processor needs to confirm whether the supplemental boarding line items should remain pending Atlas approval.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueAt: "2026-03-18T13:00:00.000Z",
    createdAt: "2026-03-17T11:45:00.000Z"
  },
  {
    id: "task_1003_1",
    workOrderId: "wo_1003_demo",
    createdById: "usr_processor_demo",
    assignedToId: "usr_processor_demo",
    title: "Confirm final utility sticker in QC",
    description: "Review the uploaded utility closet photo and clear the final QC blocker.",
    status: "OPEN",
    priority: "MEDIUM",
    dueAt: "2026-03-18T09:00:00.000Z",
    createdAt: "2026-03-16T19:08:00.000Z"
  },
  {
    id: "task_1005_1",
    workOrderId: "wo_1005_demo",
    createdById: "usr_processor_demo",
    assignedToId: "usr_contractor_demo",
    title: "Upload revision photo set",
    description: "Street-view completion and boarded-window close-up are still missing.",
    status: "OPEN",
    priority: "HIGH",
    dueAt: "2026-03-17T20:00:00.000Z",
    createdAt: "2026-03-17T13:12:00.000Z"
  }
];

export const demoWorkOrderDocuments: DemoWorkOrderDocument[] = [
  {
    id: "doc_1001_scope_matrix",
    workOrderId: "wo_1001_demo",
    serviceId: "svc_1001_secure",
    uploadedById: "usr_processor_demo",
    category: "SCOPE",
    visibility: "INTERNAL",
    label: "Scope matrix",
    fileName: "atlas-secure-scope-matrix.pdf",
    fileKey: "demo/wo_1001/documents/atlas-secure-scope-matrix.pdf",
    fileType: "application/pdf",
    fileSize: 231122,
    createdAt: "2026-03-17T08:31:00.000Z"
  },
  {
    id: "doc_1001_bid_sheet",
    workOrderId: "wo_1001_demo",
    serviceId: "svc_1001_boarding",
    uploadedById: "usr_processor_demo",
    category: "BID",
    visibility: "CLIENT",
    label: "Supplement worksheet",
    fileName: "supplement-worksheet.xlsx",
    fileKey: "demo/wo_1001/documents/supplement-worksheet.xlsx",
    fileType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    fileSize: 88642,
    createdAt: "2026-03-17T11:22:00.000Z"
  },
  {
    id: "doc_1003_plumbing",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_winterize",
    uploadedById: "usr_contractor_demo",
    category: "REPORT",
    visibility: "CLIENT",
    label: "Winterization checklist",
    fileName: "winterization-checklist.pdf",
    fileKey: "demo/wo_1003/documents/winterization-checklist.pdf",
    fileType: "application/pdf",
    fileSize: 118204,
    createdAt: "2026-03-16T18:28:00.000Z"
  },
  {
    id: "doc_1003_hoa",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_hoa",
    uploadedById: "usr_processor_demo",
    category: "QC",
    visibility: "INTERNAL",
    label: "HOA utility reference",
    fileName: "hoa-utility-reference.pdf",
    fileKey: "demo/wo_1003/documents/hoa-utility-reference.pdf",
    fileType: "application/pdf",
    fileSize: 66442,
    createdAt: "2026-03-16T19:03:00.000Z"
  },
  {
    id: "doc_1006_invoice",
    workOrderId: "wo_1006_demo",
    uploadedById: "usr_accountant_demo",
    category: "INVOICE",
    visibility: "CLIENT",
    label: "Draft invoice packet",
    fileName: "invoice-packet-wo-1006.pdf",
    fileKey: "demo/wo_1006/documents/invoice-packet-wo-1006.pdf",
    fileType: "application/pdf",
    fileSize: 145209,
    createdAt: "2026-03-14T10:08:00.000Z"
  }
];

export const demoClientSyncLogs: DemoClientSyncLog[] = [
  {
    id: "sync_1001_bid",
    workOrderId: "wo_1001_demo",
    initiatedById: "usr_processor_demo",
    type: "BID_SUBMISSION",
    status: "SUCCEEDED",
    requestSummary: {
      destination: "Atlas supplement endpoint",
      itemCount: 2,
      amountCents: dollars(910)
    },
    responseSummary: {
      clientReference: "ATL-SUP-1001",
      ackStatus: "accepted"
    },
    exportReference: "ATL-SUP-1001",
    attemptedAt: "2026-03-17T11:50:00.000Z",
    completedAt: "2026-03-17T11:50:05.000Z"
  },
  {
    id: "sync_1003_results",
    workOrderId: "wo_1003_demo",
    initiatedById: "usr_processor_demo",
    type: "RESULT_EXPORT",
    status: "PROCESSING",
    requestSummary: {
      packageSections: ["results", "photos", "qc"],
      photoCount: 6
    },
    responseSummary: {
      queue: "Horizon final package"
    },
    attemptedAt: "2026-03-17T09:20:00.000Z"
  },
  {
    id: "sync_1005_retry",
    workOrderId: "wo_1005_demo",
    initiatedById: "usr_processor_demo",
    type: "STATUS_UPDATE",
    status: "FAILED",
    requestSummary: {
      status: "REVISION_REQUIRED",
      reason: "Missing close-up repair photo"
    },
    attemptedAt: "2026-03-17T13:15:00.000Z",
    errorSummary: "Client API timeout during revision push."
  },
  {
    id: "sync_1006_invoice",
    workOrderId: "wo_1006_demo",
    initiatedById: "usr_accountant_demo",
    type: "INVOICE_SUBMISSION",
    status: "QUEUED",
    requestSummary: {
      invoiceNumber: "HF-2026-0314",
      totalCents: dollars(140)
    },
    attemptedAt: "2026-03-14T10:09:00.000Z"
  }
];

export const demoPropertyHistoryEvents: DemoPropertyHistoryEvent[] = [
  {
    id: "phe_1542_1",
    workOrderId: "wo_1001_demo",
    propertyReference: "prop_columbus_1542",
    referenceNumber: "WO-1001",
    eventType: "WORK_ORDER",
    serviceType: "INITIAL_SECURE",
    status: "ASSIGNED",
    contractorId: "ctr_sunrise_demo",
    summary: "Initial secure order dispatched to Sunrise Field Services.",
    note: "Current active order for the property.",
    createdAt: "2026-03-17T09:05:00.000Z"
  },
  {
    id: "phe_1542_2",
    propertyReference: "prop_columbus_1542",
    referenceNumber: "WO-0932",
    eventType: "WORK_ORDER",
    serviceType: "GRASS_CUT",
    status: "COMPLETED",
    contractorId: "ctr_sunrise_demo",
    summary: "Routine grass cut completed and invoiced.",
    note: "No QC exceptions.",
    createdAt: "2026-02-18T14:30:00.000Z"
  },
  {
    id: "phe_1542_3",
    propertyReference: "prop_columbus_1542",
    referenceNumber: "WO-0874",
    eventType: "BID",
    serviceType: "REPAIR",
    status: "COMPLETED",
    contractorId: "ctr_sunrise_demo",
    summary: "Window boarding supplement approved for prior vandalism event.",
    createdAt: "2026-01-11T16:10:00.000Z"
  },
  {
    id: "phe_902_1",
    workOrderId: "wo_1003_demo",
    propertyReference: "prop_tampa_902",
    referenceNumber: "WO-1003",
    eventType: "WORK_ORDER",
    serviceType: "WINTERIZATION",
    status: "QC_REVIEW",
    contractorId: "ctr_harbor_demo",
    summary: "Condo winterization package is waiting on final QC clearance.",
    createdAt: "2026-03-16T19:00:00.000Z"
  },
  {
    id: "phe_902_2",
    propertyReference: "prop_tampa_902",
    referenceNumber: "WO-0961",
    eventType: "WORK_ORDER",
    serviceType: "INSPECTION",
    status: "COMPLETED",
    contractorId: "ctr_harbor_demo",
    summary: "Occupancy verification completed for HOA inspection cycle.",
    createdAt: "2026-02-07T15:45:00.000Z"
  },
  {
    id: "phe_118_1",
    workOrderId: "wo_1006_demo",
    propertyReference: "prop_tampa_118",
    referenceNumber: "WO-1006",
    eventType: "WORK_ORDER",
    serviceType: "GRASS_CUT",
    status: "COMPLETED",
    contractorId: "ctr_harbor_demo",
    summary: "Recurring maintenance completed and queued for invoice.",
    createdAt: "2026-03-14T09:30:00.000Z"
  }
];

export const demoInvoices: DemoInvoice[] = [
  {
    id: "inv_1003_draft",
    workOrderId: "wo_1003_demo",
    clientId: "clt_horizon_demo",
    createdById: "usr_accountant_demo",
    invoiceNumber: "HF-2026-0317-D1",
    status: "DRAFT",
    subtotalCents: dollars(720),
    feesCents: dollars(20),
    deductionAmountCents: dollars(0),
    totalCents: dollars(740),
    notes: "Draft pending QC approval of the final utility sticker.",
    dueAt: "2026-03-29T17:00:00.000Z"
  },
  {
    id: "inv_1006_ready",
    workOrderId: "wo_1006_demo",
    clientId: "clt_horizon_demo",
    createdById: "usr_accountant_demo",
    invoiceNumber: "HF-2026-0314",
    status: "READY",
    subtotalCents: dollars(120),
    feesCents: dollars(30),
    deductionAmountCents: dollars(10),
    totalCents: dollars(140),
    notes: "Ready for batch submission with monthly recurring maintenance packet.",
    dueAt: "2026-03-28T17:00:00.000Z"
  }
];

export const demoPropertyProfiles: DemoPropertyProfile[] = [
  {
    propertyReference: "prop_columbus_1542",
    occupancyStatus: "VACANT",
    propertyType: "SINGLE_FAMILY",
    parcelNumber: "OH-FRA-43004-1542",
    loanNumber: "ATL-00088101",
    investorCode: "FNMA",
    yearBuilt: 1999,
    squareFeet: 1840,
    bedrooms: 3,
    bathrooms: 2,
    latitude: 39.9848,
    longitude: -82.7874,
    lockboxCode: "2048",
    occupancyVerifiedAt: "2026-03-17T08:26:00.000Z",
    utilityStatus: {
      electric: "On",
      gas: "Unknown",
      water: "Off"
    },
    accessNotes: "Rear keypad may still respond to legacy code. Confirm before forcing entry.",
    neighborhoodNotes: "HOA-managed subdivision with daylight work-hour preference."
  },
  {
    propertyReference: "prop_tampa_902",
    occupancyStatus: "VACANT",
    propertyType: "CONDO",
    parcelNumber: "FL-HIL-33602-0902",
    loanNumber: "HOR-00033107",
    investorCode: "HUD",
    yearBuilt: 2008,
    squareFeet: 1260,
    bedrooms: 2,
    bathrooms: 2,
    latitude: 27.9506,
    longitude: -82.4572,
    gateCode: "7781",
    occupancyVerifiedAt: "2026-03-16T18:10:00.000Z",
    utilityStatus: {
      electric: "Off",
      gas: "N/A",
      water: "Off"
    },
    accessNotes: "HOA requires vendor badge at front desk before using service elevator.",
    neighborhoodNotes: "Dense downtown condo tower. Loading dock access after 9 AM only."
  },
  {
    propertyReference: "prop_tampa_118",
    occupancyStatus: "VACANT",
    propertyType: "SINGLE_FAMILY",
    parcelNumber: "FL-HIL-33602-0118",
    loanNumber: "HOR-00077110",
    investorCode: "VA",
    yearBuilt: 1988,
    squareFeet: 1540,
    bedrooms: 3,
    bathrooms: 2,
    latitude: 27.9521,
    longitude: -82.4519,
    occupancyVerifiedAt: "2026-03-12T12:00:00.000Z",
    utilityStatus: {
      electric: "On",
      gas: "N/A",
      water: "On"
    },
    accessNotes: "Routine lot service only. No interior access expected.",
    neighborhoodNotes: "Recurring cut route paired with nearby Horizon assets."
  }
];
