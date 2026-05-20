import type { AppRole } from "@/lib/rbac";

const dollars = (value: number) => value * 100;

type BusinessRuleType =
  | "SLA"
  | "PHOTO_REQUIREMENT"
  | "BID_THRESHOLD"
  | "AUTO_ASSIGN"
  | "QC_CHECKLIST"
  | "CUSTOM_FIELD";

type ClientStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
type ContractorStatus = "PENDING_ONBOARDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE";
type ContractorDocumentType = "W9" | "INSURANCE" | "BACKGROUND_CHECK" | "LICENSE" | "OTHER";
type DocumentStatus = "VALID" | "EXPIRING" | "EXPIRED" | "MISSING";
type ImportSource = "MANUAL" | "CSV" | "API" | "EMAIL";
type ImportBatchStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "COMPLETED_WITH_ERRORS" | "FAILED";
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

type Priority = "LOW" | "MEDIUM" | "HIGH" | "RUSH" | "EMERGENCY";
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

type OccupancyStatus = "OCCUPIED" | "VACANT" | "UNKNOWN";
type PropertyType = "SINGLE_FAMILY" | "MULTI_FAMILY" | "CONDO" | "COMMERCIAL" | "LAND" | "OTHER";
type NoteVisibility = "INTERNAL" | "CLIENT" | "CONTRACTOR";
type WorkOrderNoteKind = "NOTE" | "MESSAGE" | "SYSTEM";
type AssignmentStatus = "OFFERED" | "ACCEPTED" | "DECLINED" | "REASSIGNED" | "COMPLETED" | "CANCELLED";
type BidType = "INITIAL" | "REBID" | "SUPPLEMENT";
type BidStatus = "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "REVISED";
type BidInternalReviewStatus = "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED";
type BidClientSubmissionStatus = "NOT_REQUIRED" | "READY" | "SUBMITTED" | "APPROVED" | "REJECTED";
type QCStatus = "PENDING" | "PASSED" | "FAILED" | "NEEDS_REVISION";
type MediaStage = "BEFORE" | "DURING" | "AFTER";
type PhotoCategory = "FRONT" | "REAR" | "STREET" | "ADDRESS" | "DAMAGE" | "DEBRIS" | "COMPLETION" | "UTILITIES" | "INTERIOR" | "OTHER";
type AttachmentCategory = "DOCUMENT" | "INVOICE" | "SCOPE" | "BID" | "QC" | "REPORT" | "IMPORT" | "OTHER";
type NotificationChannel = "IN_APP" | "EMAIL" | "SMS";
type NotificationStatus = "PENDING" | "SENT" | "FAILED" | "READ";
type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "STATUS_CHANGE" | "ASSIGN" | "UNASSIGN" | "LOGIN" | "EXPORT";
type BillingStatus = "DRAFT" | "READY_TO_INVOICE" | "INVOICED" | "PARTIALLY_PAID" | "PAID" | "VOID";
type PayoutStatus = "PENDING" | "APPROVED" | "SCHEDULED" | "PAID" | "ON_HOLD" | "VOID";

export type DemoUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  roles: AppRole[];
  contractorId?: string;
};

export type DemoClientRule = {
  id: string;
  ruleType: BusinessRuleType;
  name: string;
  description: string;
  config: Record<string, unknown>;
};

export type DemoClient = {
  id: string;
  code: string;
  slug: string;
  name: string;
  status: ClientStatus;
  primaryContactName: string;
  primaryContactEmail: string;
  billingEmail: string;
  requiresQc: boolean;
  defaultDueDays: number;
  rules: DemoClientRule[];
};

export type DemoCoverageArea = {
  id: string;
  stateCode: string;
  county?: string;
  postalCode?: string;
};

export type DemoServiceCategory = {
  id: string;
  serviceType: ServiceType;
  proficiency: number;
  isPrimary: boolean;
};

export type DemoComplianceDocument = {
  id: string;
  type: ContractorDocumentType;
  status: DocumentStatus;
  fileName: string;
  fileKey: string;
  expiresAt?: string;
  verifiedAt?: string;
  notes?: string;
};

export type DemoContractor = {
  id: string;
  userId?: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  status: ContractorStatus;
  city?: string;
  stateCode?: string;
  postalCode?: string;
  score: number;
  ratingAverage: number;
  ratingCount: number;
  onTimeRate: number;
  qcPassRate: number;
  callbackRate: number;
  averageTurnaroundHours?: number;
  maxActiveAssignments: number;
  acceptsRushOrders: boolean;
  acceptsOccupiedProperties: boolean;
  isPreferred: boolean;
  coverageAreas: DemoCoverageArea[];
  serviceCategories: DemoServiceCategory[];
  complianceDocuments: DemoComplianceDocument[];
};

export type DemoImportBatch = {
  id: string;
  clientId: string;
  createdById: string;
  source: ImportSource;
  fileName: string;
  status: ImportBatchStatus;
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
};

export type DemoStatusEvent = {
  id: string;
  fromStatus: WorkOrderStatus | null;
  toStatus: WorkOrderStatus;
  changedById?: string | null;
  createdAt: string;
  reason?: string;
};

export type DemoNote = {
  id: string;
  authorId: string;
  parentId?: string;
  subject?: string;
  kind?: WorkOrderNoteKind;
  visibility: NoteVisibility;
  body: string;
  createdAt: string;
};

export type DemoAssignment = {
  id: string;
  contractorId: string;
  assignedById: string;
  sequence: number;
  status: AssignmentStatus;
  assignedAt: string;
  acceptedAt?: string;
  dueAt?: string;
  message?: string;
  reason?: string;
};

export type DemoAttachment = {
  id: string;
  workOrderId: string;
  noteId?: string;
  uploadedById: string;
  category: AttachmentCategory;
  fileName: string;
  fileKey: string;
  fileType?: string;
  fileSize?: number;
  createdAt: string;
};

export type DemoBidLineItem = {
  id: string;
  lineCode: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
};

export type DemoBid = {
  id: string;
  contractorId: string;
  createdById?: string;
  reviewedById?: string;
  parentBidId?: string;
  type: BidType;
  status: BidStatus;
  internalReviewStatus: BidInternalReviewStatus;
  clientSubmissionStatus: BidClientSubmissionStatus;
  amountCents: number;
  reason?: string;
  internalReviewNote?: string;
  clientSubmissionNote?: string;
  thresholdAmountCents?: number;
  requiresClientApproval: boolean;
  clientReference?: string;
  createdAt: string;
  submittedAt: string;
  reviewedAt?: string;
  clientSubmittedAt?: string;
  clientRespondedAt?: string;
  lineItems: DemoBidLineItem[];
};

export type DemoQcReview = {
  id: string;
  reviewerId: string;
  status: QCStatus;
  score?: number;
  summary?: string;
  checklist?: Record<string, unknown>;
};

export type DemoWorkOrder = {
  id: string;
  orderNumber: string;
  externalRef: string;
  clientId: string;
  importBatchId?: string;
  createdById: string;
  importedById: string;
  processorId: string;
  coordinatorId?: string;
  currentContractorId?: string;
  address1: string;
  city: string;
  stateCode: string;
  postalCode: string;
  propertyReference?: string;
  propertyType: PropertyType;
  occupancyStatus: OccupancyStatus;
  serviceType: ServiceType;
  priority: Priority;
  status: WorkOrderStatus;
  etaAt?: string;
  clientDueDate?: string;
  contractorDueDate?: string;
  estimatedAmountCents?: number;
  approvedAmountCents?: number;
  invoicedAmountCents?: number;
  payoutAmountCents?: number;
  instructions?: string;
  latestSubmissionAt?: string;
  completedAt?: string;
  finalSubmittedAt?: string;
  timeline: DemoStatusEvent[];
  notes: DemoNote[];
  assignments: DemoAssignment[];
  bids: DemoBid[];
  qcReviews: DemoQcReview[];
};

export type DemoPhoto = {
  id: string;
  workOrderId: string;
  serviceId?: string;
  contractorId?: string;
  uploadedById?: string;
  category: PhotoCategory;
  stage?: MediaStage;
  label?: string;
  isLabeled?: boolean;
  fileName: string;
  fileKey: string;
  caption?: string;
  takenAt?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type DemoNotification = {
  id: string;
  userId: string;
  workOrderId?: string;
  type: string;
  title: string;
  body: string;
  channel: NotificationChannel;
  status: NotificationStatus;
};

export type DemoAuditLog = {
  id: string;
  actorId?: string;
  workOrderId?: string;
  entityType: string;
  entityId: string;
  action: AuditAction;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type DemoBillingRecord = {
  id: string;
  clientId: string;
  workOrderId: string;
  createdById?: string;
  invoiceNumber?: string;
  status: BillingStatus;
  subtotalCents: number;
  feesCents: number;
  deductionAmountCents: number;
  totalCents: number;
  notes?: string;
  billedAt?: string;
  dueAt?: string;
  paidAt?: string;
};

export type DemoPayout = {
  id: string;
  workOrderId: string;
  contractorId: string;
  createdById?: string;
  status: PayoutStatus;
  grossAmountCents?: number;
  deductionAmountCents: number;
  amountCents: number;
  referenceNumber?: string;
  notes?: string;
  approvedAt?: string;
  scheduledAt?: string;
  paidAt?: string;
};

export const demoUsers: DemoUser[] = [
  { id: "usr_owner_demo", name: "Olivia Owner", email: "owner@preserveflow.demo", password: "DemoPass123!", roles: ["OWNER"] },
  { id: "usr_ceo_demo", name: "Chris CEO", email: "ceo@preserveflow.demo", password: "DemoPass123!", roles: ["CEO"] },
  { id: "usr_md_demo", name: "Morgan Director", email: "md@preserveflow.demo", password: "DemoPass123!", roles: ["MD"] },
  { id: "usr_accountant_demo", name: "Avery Accountant", email: "accounting@preserveflow.demo", password: "DemoPass123!", roles: ["ACCOUNTANT"] },
  { id: "usr_coordinator_demo", name: "Casey Coordinator", email: "coordinator@preserveflow.demo", password: "DemoPass123!", roles: ["COORDINATOR"] },
  { id: "usr_importer_demo", name: "Indigo Importer", email: "importer@preserveflow.demo", password: "DemoPass123!", roles: ["IMPORTER"] },
  { id: "usr_processor_demo", name: "Parker Processor", email: "processor@preserveflow.demo", password: "DemoPass123!", roles: ["PROCESSOR"] },
  { id: "usr_client_demo", name: "Mia Client Services", email: "mcs@preserveflow.demo", password: "DemoPass123!", roles: ["CLIENT_MCS"] },
  { id: "usr_contractor_demo", name: "Terry Contractor", email: "contractor@preserveflow.demo", password: "DemoPass123!", roles: ["CONTRACTOR"], contractorId: "ctr_sunrise_demo" }
];

export const demoClients: DemoClient[] = [
  {
    id: "clt_atlas_demo",
    code: "ATLAS",
    slug: "atlas-servicing",
    name: "Atlas Servicing",
    status: "ACTIVE",
    primaryContactName: "Alicia Matthews",
    primaryContactEmail: "operations@atlas.demo",
    billingEmail: "billing@atlas.demo",
    requiresQc: true,
    defaultDueDays: 4,
    rules: [
      {
        id: "rule_atlas_photos",
        ruleType: "PHOTO_REQUIREMENT",
        name: "Atlas completion photos",
        description: "Require front, rear, address, debris, and completion photos before final submission.",
        config: {
          requiredCategories: ["FRONT", "REAR", "ADDRESS", "DEBRIS", "COMPLETION"],
          minimumPhotoCount: 8
        }
      },
      {
        id: "rule_atlas_rebid",
        ruleType: "BID_THRESHOLD",
        name: "Atlas rebid threshold",
        description: "Trigger rebid workflow for bids above $750.",
        config: {
          thresholdCents: 75000
        }
      }
    ]
  },
  {
    id: "clt_cascade_demo",
    code: "CASCADE",
    slug: "cascade-national",
    name: "Cascade National",
    status: "ACTIVE",
    primaryContactName: "Jordan Lee",
    primaryContactEmail: "vendor@cascade.demo",
    billingEmail: "ap@cascade.demo",
    requiresQc: true,
    defaultDueDays: 5,
    rules: [
      {
        id: "rule_cascade_sla",
        ruleType: "SLA",
        name: "Cascade rush SLA",
        description: "Rush orders require assignment within 60 minutes.",
        config: {
          assignmentMinutes: 60,
          priority: "RUSH"
        }
      }
    ]
  },
  {
    id: "clt_horizon_demo",
    code: "HORIZON",
    slug: "horizon-default",
    name: "Horizon Asset Services",
    status: "ACTIVE",
    primaryContactName: "Taylor White",
    primaryContactEmail: "defaults@horizon.demo",
    billingEmail: "invoices@horizon.demo",
    requiresQc: false,
    defaultDueDays: 7,
    rules: [
      {
        id: "rule_horizon_assign",
        ruleType: "AUTO_ASSIGN",
        name: "Horizon preferred vendor routing",
        description: "Prefer preferred contractors within state coverage.",
        config: {
          preferredOnly: true
        }
      }
    ]
  }
] ;

export const demoContractors: DemoContractor[] = [
  {
    id: "ctr_sunrise_demo",
    userId: "usr_contractor_demo",
    companyName: "Sunrise Field Services",
    contactName: "Terry Contractor",
    email: "contractor@preserveflow.demo",
    phone: "(555) 100-1001",
    status: "ACTIVE",
    city: "Columbus",
    stateCode: "OH",
    postalCode: "43004",
    score: 92,
    ratingAverage: 4.8,
    ratingCount: 126,
    onTimeRate: 96,
    qcPassRate: 94,
    callbackRate: 3,
    averageTurnaroundHours: 21,
    maxActiveAssignments: 8,
    acceptsRushOrders: true,
    acceptsOccupiedProperties: false,
    isPreferred: true,
    coverageAreas: [
      { id: "cov_sunrise_oh", stateCode: "OH", county: "Franklin", postalCode: "43004" },
      { id: "cov_sunrise_in", stateCode: "IN", county: "Marion", postalCode: "46201" }
    ],
    serviceCategories: [
      { id: "svc_sunrise_secure", serviceType: "INITIAL_SECURE", proficiency: 95, isPrimary: true },
      { id: "svc_sunrise_repair", serviceType: "REPAIR", proficiency: 88, isPrimary: false },
      { id: "svc_sunrise_inspection", serviceType: "INSPECTION", proficiency: 91, isPrimary: false }
    ],
    complianceDocuments: [
      {
        id: "doc_sunrise_w9",
        type: "W9",
        status: "VALID",
        fileName: "sunrise-w9.pdf",
        fileKey: "contractors/ctr_sunrise_demo/w9.pdf",
        verifiedAt: "2026-02-10T15:00:00.000Z"
      },
      {
        id: "doc_sunrise_insurance",
        type: "INSURANCE",
        status: "VALID",
        fileName: "sunrise-insurance.pdf",
        fileKey: "contractors/ctr_sunrise_demo/insurance.pdf",
        expiresAt: "2026-12-31T00:00:00.000Z",
        verifiedAt: "2026-02-10T15:10:00.000Z"
      },
      {
        id: "doc_sunrise_background",
        type: "BACKGROUND_CHECK",
        status: "VALID",
        fileName: "sunrise-background-check.pdf",
        fileKey: "contractors/ctr_sunrise_demo/background-check.pdf",
        verifiedAt: "2026-02-10T15:12:00.000Z"
      }
    ]
  },
  {
    id: "ctr_blue_demo",
    companyName: "Blue Ridge Preservation",
    contactName: "Sam Rivers",
    email: "sam@blueridge.demo",
    phone: "(555) 100-1002",
    status: "ACTIVE",
    city: "Charlotte",
    stateCode: "NC",
    postalCode: "28202",
    score: 87,
    ratingAverage: 4.5,
    ratingCount: 84,
    onTimeRate: 88,
    qcPassRate: 89,
    callbackRate: 6,
    averageTurnaroundHours: 28,
    maxActiveAssignments: 6,
    acceptsRushOrders: true,
    acceptsOccupiedProperties: true,
    isPreferred: false,
    coverageAreas: [
      { id: "cov_blue_nc", stateCode: "NC", county: "Mecklenburg", postalCode: "28202" },
      { id: "cov_blue_sc", stateCode: "SC", county: "York", postalCode: "29730" }
    ],
    serviceCategories: [
      { id: "svc_blue_debris", serviceType: "DEBRIS_REMOVAL", proficiency: 93, isPrimary: true },
      { id: "svc_blue_grass", serviceType: "GRASS_CUT", proficiency: 86, isPrimary: false },
      { id: "svc_blue_repair", serviceType: "REPAIR", proficiency: 79, isPrimary: false }
    ],
    complianceDocuments: [
      {
        id: "doc_blue_w9",
        type: "W9",
        status: "VALID",
        fileName: "blue-ridge-w9.pdf",
        fileKey: "contractors/ctr_blue_demo/w9.pdf",
        verifiedAt: "2026-01-28T14:00:00.000Z"
      },
      {
        id: "doc_blue_insurance",
        type: "INSURANCE",
        status: "EXPIRING",
        fileName: "blue-ridge-insurance.pdf",
        fileKey: "contractors/ctr_blue_demo/insurance.pdf",
        expiresAt: "2026-04-10T00:00:00.000Z",
        verifiedAt: "2026-01-28T14:05:00.000Z",
        notes: "Renewal requested from vendor management."
      }
    ]
  },
  {
    id: "ctr_crest_demo",
    companyName: "Crestline Maintenance",
    contactName: "Dana Cruz",
    email: "dana@crestline.demo",
    phone: "(555) 100-1003",
    status: "PENDING_ONBOARDING",
    city: "Dallas",
    stateCode: "TX",
    postalCode: "75201",
    score: 78,
    ratingAverage: 4.1,
    ratingCount: 19,
    onTimeRate: 81,
    qcPassRate: 76,
    callbackRate: 11,
    averageTurnaroundHours: 35,
    maxActiveAssignments: 4,
    acceptsRushOrders: false,
    acceptsOccupiedProperties: false,
    isPreferred: false,
    coverageAreas: [
      { id: "cov_crest_tx", stateCode: "TX", county: "Dallas", postalCode: "75201" }
    ],
    serviceCategories: [
      { id: "svc_crest_winter", serviceType: "WINTERIZATION", proficiency: 82, isPrimary: true },
      { id: "svc_crest_maintenance", serviceType: "RECURRING_MAINTENANCE", proficiency: 80, isPrimary: false }
    ],
    complianceDocuments: [
      {
        id: "doc_crest_insurance",
        type: "INSURANCE",
        status: "EXPIRING",
        fileName: "crestline-insurance.pdf",
        fileKey: "contractors/ctr_crest_demo/insurance.pdf",
        expiresAt: "2026-03-28T00:00:00.000Z",
        notes: "Onboarding in progress."
      }
    ]
  },
  {
    id: "ctr_harbor_demo",
    companyName: "Harbor Asset Repair",
    contactName: "Ryan Cole",
    email: "ryan@harbor.demo",
    phone: "(555) 100-1004",
    status: "ACTIVE",
    city: "Tampa",
    stateCode: "FL",
    postalCode: "33602",
    score: 89,
    ratingAverage: 4.7,
    ratingCount: 57,
    onTimeRate: 93,
    qcPassRate: 91,
    callbackRate: 4,
    averageTurnaroundHours: 18,
    maxActiveAssignments: 7,
    acceptsRushOrders: true,
    acceptsOccupiedProperties: true,
    isPreferred: true,
    coverageAreas: [
      { id: "cov_harbor_fl", stateCode: "FL", county: "Hillsborough", postalCode: "33602" }
    ],
    serviceCategories: [
      { id: "svc_harbor_winter", serviceType: "WINTERIZATION", proficiency: 94, isPrimary: true },
      { id: "svc_harbor_repair", serviceType: "REPAIR", proficiency: 90, isPrimary: false },
      { id: "svc_harbor_secure", serviceType: "INITIAL_SECURE", proficiency: 88, isPrimary: false }
    ],
    complianceDocuments: [
      {
        id: "doc_harbor_w9",
        type: "W9",
        status: "VALID",
        fileName: "harbor-w9.pdf",
        fileKey: "contractors/ctr_harbor_demo/w9.pdf",
        verifiedAt: "2026-02-02T12:00:00.000Z"
      },
      {
        id: "doc_harbor_insurance",
        type: "INSURANCE",
        status: "VALID",
        fileName: "harbor-insurance.pdf",
        fileKey: "contractors/ctr_harbor_demo/insurance.pdf",
        expiresAt: "2027-01-15T00:00:00.000Z",
        verifiedAt: "2026-02-02T12:05:00.000Z"
      },
      {
        id: "doc_harbor_license",
        type: "LICENSE",
        status: "VALID",
        fileName: "harbor-license.pdf",
        fileKey: "contractors/ctr_harbor_demo/license.pdf",
        expiresAt: "2026-11-15T00:00:00.000Z",
        verifiedAt: "2026-02-02T12:08:00.000Z"
      }
    ]
  }
] ;

export const demoImportBatches: DemoImportBatch[] = [
  {
    id: "imp_atlas_demo",
    clientId: "clt_atlas_demo",
    createdById: "usr_importer_demo",
    source: "CSV",
    fileName: "atlas-2026-03-17.csv",
    status: "COMPLETED",
    totalRecords: 18,
    successfulRecords: 18,
    failedRecords: 0
  }
] ;

export const demoWorkOrders: DemoWorkOrder[] = [
  {
    id: "wo_1001_demo",
    orderNumber: "WO-1001",
    externalRef: "ATL-88101",
    clientId: "clt_atlas_demo",
    importBatchId: "imp_atlas_demo",
    createdById: "usr_importer_demo",
    importedById: "usr_importer_demo",
    processorId: "usr_processor_demo",
    coordinatorId: "usr_coordinator_demo",
    currentContractorId: "ctr_sunrise_demo",
    address1: "1542 Pine Harbor Dr",
    city: "Columbus",
    stateCode: "OH",
    postalCode: "43004",
    propertyReference: "prop_columbus_1542",
    propertyType: "SINGLE_FAMILY",
    occupancyStatus: "VACANT",
    serviceType: "INITIAL_SECURE",
    priority: "RUSH",
    status: "ASSIGNED",
    etaAt: "2026-03-18T10:30:00.000Z",
    clientDueDate: "2026-03-18T17:00:00.000Z",
    contractorDueDate: "2026-03-18T12:00:00.000Z",
    estimatedAmountCents: dollars(450),
    approvedAmountCents: dollars(450),
    payoutAmountCents: dollars(280),
    instructions: "Secure rear entry, post vacancy notice, and upload full photo set.",
    timeline: [
      { id: "st_1001_1", fromStatus: null, toStatus: "IMPORTED", changedById: "usr_importer_demo", createdAt: "2026-03-17T08:00:00.000Z", reason: "CSV import received from Atlas." },
      { id: "st_1001_2", fromStatus: "IMPORTED", toStatus: "IN_REVIEW", changedById: "usr_processor_demo", createdAt: "2026-03-17T08:20:00.000Z", reason: "Processor validated address and scope." },
      { id: "st_1001_3", fromStatus: "IN_REVIEW", toStatus: "ASSIGNED", changedById: "usr_coordinator_demo", createdAt: "2026-03-17T09:05:00.000Z", reason: "Assigned preferred Ohio contractor." }
    ],
    notes: [
      {
        id: "note_1001_1",
        authorId: "usr_processor_demo",
        visibility: "INTERNAL",
        kind: "NOTE",
        subject: "Allowance review",
        body: "Lock change included in standard allowance.",
        createdAt: "2026-03-17T08:28:00.000Z"
      },
      {
        id: "note_1001_2",
        authorId: "usr_coordinator_demo",
        visibility: "CONTRACTOR",
        kind: "MESSAGE",
        subject: "Access code confirmation",
        body: "Confirm access code before arrival.",
        createdAt: "2026-03-17T09:06:00.000Z"
      },
      {
        id: "note_1001_3",
        authorId: "usr_contractor_demo",
        parentId: "note_1001_2",
        visibility: "CONTRACTOR",
        kind: "MESSAGE",
        body: "Received. I will confirm keypad access on arrival and upload the before set first.",
        createdAt: "2026-03-17T09:18:00.000Z"
      }
    ],
    assignments: [
      {
        id: "asn_1001_1",
        contractorId: "ctr_sunrise_demo",
        assignedById: "usr_coordinator_demo",
        sequence: 1,
        status: "ACCEPTED",
        assignedAt: "2026-03-17T09:05:00.000Z",
        acceptedAt: "2026-03-17T09:17:00.000Z",
        dueAt: "2026-03-18T12:00:00.000Z",
        message: "Rush Atlas secure order."
      }
    ],
    bids: [
      {
        id: "bid_1001_1",
        contractorId: "ctr_sunrise_demo",
        createdById: "usr_contractor_demo",
        reviewedById: "usr_processor_demo",
        type: "INITIAL",
        status: "APPROVED",
        internalReviewStatus: "APPROVED",
        clientSubmissionStatus: "NOT_REQUIRED",
        amountCents: dollars(450),
        reason: "Initial secure allowance with rear entry secure and vacancy posting.",
        internalReviewNote: "Within Atlas standard cap. No client escalation required.",
        thresholdAmountCents: dollars(750),
        requiresClientApproval: false,
        createdAt: "2026-03-17T09:42:00.000Z",
        submittedAt: "2026-03-17T09:45:00.000Z",
        reviewedAt: "2026-03-17T10:02:00.000Z",
        lineItems: [
          {
            id: "bid_1001_1_l1",
            lineCode: "SECURE",
            description: "Rear entry secure and lock verification",
            quantity: 1,
            unitPriceCents: dollars(250),
            totalPriceCents: dollars(250)
          },
          {
            id: "bid_1001_1_l2",
            lineCode: "NOTICE",
            description: "Vacancy posting and exterior photo package",
            quantity: 1,
            unitPriceCents: dollars(200),
            totalPriceCents: dollars(200)
          }
        ]
      },
      {
        id: "bid_1001_2",
        contractorId: "ctr_sunrise_demo",
        createdById: "usr_contractor_demo",
        reviewedById: "usr_processor_demo",
        type: "SUPPLEMENT",
        status: "APPROVED",
        internalReviewStatus: "APPROVED",
        clientSubmissionStatus: "SUBMITTED",
        amountCents: dollars(910),
        reason: "Additional boarding and debris haul requested after interior access update.",
        internalReviewNote: "Processor approved and escalated to Atlas because the supplement exceeds the client threshold.",
        clientSubmissionNote: "Submitted to Atlas for supplement authorization.",
        thresholdAmountCents: dollars(750),
        requiresClientApproval: true,
        clientReference: "ATL-SUP-1001",
        createdAt: "2026-03-17T11:10:00.000Z",
        submittedAt: "2026-03-17T11:18:00.000Z",
        reviewedAt: "2026-03-17T11:42:00.000Z",
        clientSubmittedAt: "2026-03-17T11:50:00.000Z",
        lineItems: [
          {
            id: "bid_1001_2_l1",
            lineCode: "BOARD",
            description: "Board two broken side windows",
            quantity: 2,
            unitPriceCents: dollars(180),
            totalPriceCents: dollars(360)
          },
          {
            id: "bid_1001_2_l2",
            lineCode: "DEBRIS",
            description: "Interior debris removal and disposal",
            quantity: 1,
            unitPriceCents: dollars(550),
            totalPriceCents: dollars(550)
          }
        ]
      }
    ],
    qcReviews: []
  },
  {
    id: "wo_1002_demo",
    orderNumber: "WO-1002",
    externalRef: "CAS-44018",
    clientId: "clt_cascade_demo",
    createdById: "usr_importer_demo",
    importedById: "usr_importer_demo",
    processorId: "usr_processor_demo",
    coordinatorId: "usr_coordinator_demo",
    currentContractorId: "ctr_blue_demo",
    address1: "88 Cherry Knoll Rd",
    city: "Charlotte",
    stateCode: "NC",
    postalCode: "28202",
    propertyReference: "prop_charlotte_88",
    propertyType: "SINGLE_FAMILY",
    occupancyStatus: "VACANT",
    serviceType: "DEBRIS_REMOVAL",
    priority: "HIGH",
    status: "REBID_REQUIRED",
    clientDueDate: "2026-03-20T17:00:00.000Z",
    contractorDueDate: "2026-03-19T17:00:00.000Z",
    estimatedAmountCents: dollars(650),
    approvedAmountCents: dollars(650),
    payoutAmountCents: dollars(410),
    instructions: "Front and rear debris removal; estimate additional dump fees separately.",
    timeline: [
      { id: "st_1002_1", fromStatus: null, toStatus: "IMPORTED", changedById: "usr_importer_demo", createdAt: "2026-03-16T11:30:00.000Z", reason: "Cascade API import." },
      { id: "st_1002_2", fromStatus: "IMPORTED", toStatus: "ASSIGNED", changedById: "usr_coordinator_demo", createdAt: "2026-03-16T12:05:00.000Z", reason: "Assigned North Carolina coverage vendor." },
      { id: "st_1002_3", fromStatus: "ASSIGNED", toStatus: "REBID_REQUIRED", changedById: "usr_processor_demo", createdAt: "2026-03-17T07:50:00.000Z", reason: "Dump fees exceeded threshold." }
    ],
    notes: [
      { id: "note_1002_1", authorId: "usr_processor_demo", visibility: "INTERNAL", body: "Need revised line-item breakout for dump fees.", createdAt: "2026-03-17T07:55:00.000Z" }
    ],
    assignments: [
      {
        id: "asn_1002_1",
        contractorId: "ctr_blue_demo",
        assignedById: "usr_coordinator_demo",
        sequence: 1,
        status: "ACCEPTED",
        assignedAt: "2026-03-16T12:05:00.000Z",
        acceptedAt: "2026-03-16T12:20:00.000Z",
        dueAt: "2026-03-19T17:00:00.000Z",
        message: "Initial debris removal order."
      }
    ],
    bids: [
      {
        id: "bid_1002_1",
        contractorId: "ctr_blue_demo",
        createdById: "usr_processor_demo",
        reviewedById: "usr_processor_demo",
        type: "INITIAL",
        status: "REJECTED",
        internalReviewStatus: "REJECTED",
        clientSubmissionStatus: "NOT_REQUIRED",
        amountCents: dollars(980),
        reason: "Exceeded client cap; submit line-item rebid.",
        internalReviewNote: "Rejected pending a line-item rebid for dump fees and haul count.",
        requiresClientApproval: false,
        createdAt: "2026-03-17T06:52:00.000Z",
        submittedAt: "2026-03-17T07:00:00.000Z",
        reviewedAt: "2026-03-17T07:50:00.000Z",
        lineItems: [
          { id: "bid_1002_1_l1", lineCode: "DEBRIS", description: "Front and rear debris removal", quantity: 1, unitPriceCents: dollars(650), totalPriceCents: dollars(650) },
          { id: "bid_1002_1_l2", lineCode: "DUMP", description: "Additional dump fees", quantity: 1, unitPriceCents: dollars(330), totalPriceCents: dollars(330) }
        ]
      },
      {
        id: "bid_1002_2",
        contractorId: "ctr_blue_demo",
        createdById: "usr_processor_demo",
        parentBidId: "bid_1002_1",
        type: "REBID",
        status: "SUBMITTED",
        internalReviewStatus: "PENDING",
        clientSubmissionStatus: "NOT_REQUIRED",
        amountCents: dollars(840),
        reason: "Rebid with dump fees broken out by container count and haul volume.",
        requiresClientApproval: false,
        createdAt: "2026-03-17T08:15:00.000Z",
        submittedAt: "2026-03-17T08:24:00.000Z",
        lineItems: [
          { id: "bid_1002_2_l1", lineCode: "DEBRIS", description: "Front and rear debris removal", quantity: 1, unitPriceCents: dollars(620), totalPriceCents: dollars(620) },
          { id: "bid_1002_2_l2", lineCode: "DUMP", description: "Two dump runs with manifest support", quantity: 2, unitPriceCents: dollars(110), totalPriceCents: dollars(220) }
        ]
      }
    ],
    qcReviews: []
  },
  {
    id: "wo_1003_demo",
    orderNumber: "WO-1003",
    externalRef: "HOR-33107",
    clientId: "clt_horizon_demo",
    createdById: "usr_importer_demo",
    importedById: "usr_importer_demo",
    processorId: "usr_processor_demo",
    coordinatorId: "usr_coordinator_demo",
    currentContractorId: "ctr_harbor_demo",
    address1: "902 Gulfside Ave",
    city: "Tampa",
    stateCode: "FL",
    postalCode: "33602",
    propertyReference: "prop_tampa_902",
    propertyType: "CONDO",
    occupancyStatus: "VACANT",
    serviceType: "WINTERIZATION",
    priority: "MEDIUM",
    status: "QC_REVIEW",
    clientDueDate: "2026-03-22T17:00:00.000Z",
    contractorDueDate: "2026-03-19T15:00:00.000Z",
    estimatedAmountCents: dollars(720),
    approvedAmountCents: dollars(720),
    payoutAmountCents: dollars(460),
    instructions: "Winterize per condo standards and verify HOA water shutoff.",
    timeline: [
      { id: "st_1003_1", fromStatus: null, toStatus: "IMPORTED", changedById: "usr_importer_demo", createdAt: "2026-03-15T10:00:00.000Z", reason: "Manual Horizon entry." },
      { id: "st_1003_2", fromStatus: "IMPORTED", toStatus: "ASSIGNED", changedById: "usr_coordinator_demo", createdAt: "2026-03-15T10:45:00.000Z", reason: "Assigned Florida preferred vendor." },
      { id: "st_1003_3", fromStatus: "ASSIGNED", toStatus: "SUBMITTED", changedById: "usr_contractor_demo", createdAt: "2026-03-16T18:30:00.000Z", reason: "Contractor submitted field completion." },
      { id: "st_1003_4", fromStatus: "SUBMITTED", toStatus: "QC_REVIEW", changedById: "usr_processor_demo", createdAt: "2026-03-16T19:00:00.000Z", reason: "Queued for processor QC." }
    ],
    notes: [
      {
        id: "note_1003_1",
        authorId: "usr_contractor_demo",
        visibility: "CONTRACTOR",
        kind: "MESSAGE",
        subject: "HOA utility note",
        body: "HOA shutoff valve was located in utility closet.",
        createdAt: "2026-03-16T18:22:00.000Z"
      },
      {
        id: "note_1003_2",
        authorId: "usr_processor_demo",
        parentId: "note_1003_1",
        visibility: "CLIENT",
        kind: "MESSAGE",
        body: "Processor will include this note in the final Horizon package after QC clears.",
        createdAt: "2026-03-16T19:02:00.000Z"
      }
    ],
    assignments: [
      {
        id: "asn_1003_1",
        contractorId: "ctr_harbor_demo",
        assignedById: "usr_coordinator_demo",
        sequence: 1,
        status: "COMPLETED",
        assignedAt: "2026-03-15T10:45:00.000Z",
        acceptedAt: "2026-03-15T11:10:00.000Z",
        dueAt: "2026-03-19T15:00:00.000Z",
        message: "Preferred vendor route for Horizon."
      }
    ],
    bids: [],
    qcReviews: [
      {
        id: "qc_1003_1",
        reviewerId: "usr_processor_demo",
        status: "PENDING",
        score: 87,
        summary: "Final photo set present; verifying utility labels.",
        checklist: {
          frontPhoto: true,
          rearPhoto: true,
          utilitySticker: false
        }
      }
    ]
  },
  {
    id: "wo_1004_demo",
    orderNumber: "WO-1004",
    externalRef: "ATL-99131",
    clientId: "clt_atlas_demo",
    createdById: "usr_importer_demo",
    importedById: "usr_importer_demo",
    processorId: "usr_processor_demo",
    coordinatorId: "usr_coordinator_demo",
    address1: "621 Northfield Ct",
    city: "Indianapolis",
    stateCode: "IN",
    postalCode: "46201",
    propertyReference: "prop_indianapolis_621",
    propertyType: "SINGLE_FAMILY",
    occupancyStatus: "UNKNOWN",
    serviceType: "INSPECTION",
    priority: "HIGH",
    status: "READY_TO_ASSIGN",
    clientDueDate: "2026-03-19T17:00:00.000Z",
    estimatedAmountCents: dollars(95),
    approvedAmountCents: dollars(95),
    instructions: "Occupancy inspection with utilities verification.",
    timeline: [
      { id: "st_1004_1", fromStatus: null, toStatus: "IMPORTED", changedById: "usr_importer_demo", createdAt: "2026-03-17T06:10:00.000Z", reason: "Atlas morning import." },
      { id: "st_1004_2", fromStatus: "IMPORTED", toStatus: "READY_TO_ASSIGN", changedById: "usr_processor_demo", createdAt: "2026-03-17T06:45:00.000Z", reason: "Inspection scope categorized." }
    ],
    notes: [],
    assignments: [],
    bids: [],
    qcReviews: []
  },
  {
    id: "wo_1005_demo",
    orderNumber: "WO-1005",
    externalRef: "CAS-55218",
    clientId: "clt_cascade_demo",
    createdById: "usr_importer_demo",
    importedById: "usr_importer_demo",
    processorId: "usr_processor_demo",
    coordinatorId: "usr_coordinator_demo",
    currentContractorId: "ctr_sunrise_demo",
    address1: "77 Maple Crest Rd",
    city: "Cincinnati",
    stateCode: "OH",
    postalCode: "45202",
    propertyReference: "prop_cincinnati_77",
    propertyType: "MULTI_FAMILY",
    occupancyStatus: "VACANT",
    serviceType: "REPAIR",
    priority: "EMERGENCY",
    status: "REVISION_REQUIRED",
    clientDueDate: "2026-03-18T10:00:00.000Z",
    contractorDueDate: "2026-03-17T22:00:00.000Z",
    estimatedAmountCents: dollars(1_250),
    approvedAmountCents: dollars(1_050),
    payoutAmountCents: dollars(760),
    instructions: "Board broken rear window and provide revision photos after completion.",
    timeline: [
      { id: "st_1005_1", fromStatus: null, toStatus: "IMPORTED", changedById: "usr_importer_demo", createdAt: "2026-03-17T02:00:00.000Z", reason: "After-hours emergency API order." },
      { id: "st_1005_2", fromStatus: "IMPORTED", toStatus: "ASSIGNED", changedById: "usr_coordinator_demo", createdAt: "2026-03-17T02:25:00.000Z", reason: "Emergency dispatch." },
      { id: "st_1005_3", fromStatus: "ASSIGNED", toStatus: "REVISION_REQUIRED", changedById: "usr_processor_demo", createdAt: "2026-03-17T13:10:00.000Z", reason: "Missing close-up repair photo." }
    ],
    notes: [
      {
        id: "note_1005_1",
        authorId: "usr_processor_demo",
        visibility: "CONTRACTOR",
        kind: "MESSAGE",
        subject: "Revision request",
        body: "Upload boarded window close-up and completion photo from street view.",
        createdAt: "2026-03-17T13:12:00.000Z"
      }
    ],
    assignments: [
      {
        id: "asn_1005_1",
        contractorId: "ctr_sunrise_demo",
        assignedById: "usr_coordinator_demo",
        sequence: 1,
        status: "ACCEPTED",
        assignedAt: "2026-03-17T02:25:00.000Z",
        acceptedAt: "2026-03-17T02:34:00.000Z",
        dueAt: "2026-03-17T22:00:00.000Z",
        message: "Emergency secure board-up."
      }
    ],
    bids: [],
    qcReviews: []
  },
  {
    id: "wo_1006_demo",
    orderNumber: "WO-1006",
    externalRef: "HOR-77110",
    clientId: "clt_horizon_demo",
    createdById: "usr_importer_demo",
    importedById: "usr_importer_demo",
    processorId: "usr_processor_demo",
    coordinatorId: "usr_coordinator_demo",
    currentContractorId: "ctr_harbor_demo",
    address1: "118 Harbor View Ln",
    city: "Tampa",
    stateCode: "FL",
    postalCode: "33602",
    propertyReference: "prop_tampa_118",
    propertyType: "SINGLE_FAMILY",
    occupancyStatus: "VACANT",
    serviceType: "GRASS_CUT",
    priority: "LOW",
    status: "COMPLETED",
    clientDueDate: "2026-03-14T17:00:00.000Z",
    contractorDueDate: "2026-03-13T17:00:00.000Z",
    estimatedAmountCents: dollars(120),
    approvedAmountCents: dollars(120),
    payoutAmountCents: dollars(85),
    instructions: "Routine lot cut, edge driveway, bag clippings.",
    latestSubmissionAt: "2026-03-13T14:00:00.000Z",
    completedAt: "2026-03-14T09:30:00.000Z",
    finalSubmittedAt: "2026-03-14T10:00:00.000Z",
    timeline: [
      { id: "st_1006_1", fromStatus: null, toStatus: "IMPORTED", changedById: "usr_importer_demo", createdAt: "2026-03-12T12:00:00.000Z", reason: "Scheduled maintenance import." },
      { id: "st_1006_2", fromStatus: "IMPORTED", toStatus: "ASSIGNED", changedById: "usr_coordinator_demo", createdAt: "2026-03-12T12:15:00.000Z", reason: "Assigned recurring vendor." },
      { id: "st_1006_3", fromStatus: "ASSIGNED", toStatus: "COMPLETED", changedById: "usr_processor_demo", createdAt: "2026-03-14T09:30:00.000Z", reason: "Final package sent to Horizon." }
    ],
    notes: [],
    assignments: [
      {
        id: "asn_1006_1",
        contractorId: "ctr_harbor_demo",
        assignedById: "usr_coordinator_demo",
        sequence: 1,
        status: "COMPLETED",
        assignedAt: "2026-03-12T12:15:00.000Z",
        acceptedAt: "2026-03-12T12:40:00.000Z",
        dueAt: "2026-03-13T17:00:00.000Z",
        message: "Recurring maintenance."
      }
    ],
    bids: [],
    qcReviews: []
  }
] ;

export const demoPhotos: DemoPhoto[] = [
  {
    id: "pho_1001_front_before",
    workOrderId: "wo_1001_demo",
    serviceId: "svc_1001_secure",
    contractorId: "ctr_sunrise_demo",
    uploadedById: "usr_contractor_demo",
    category: "FRONT",
    stage: "BEFORE",
    label: "Front elevation",
    isLabeled: true,
    fileName: "front-before.jpg",
    fileKey: "demo/wo_1001/photos/front-before.jpg",
    caption: "Front elevation before secure work.",
    takenAt: "2026-03-18T09:54:00.000Z",
    metadata: { device: "iPhone 15", gps: true },
    createdAt: "2026-03-18T09:56:00.000Z"
  },
  {
    id: "pho_1001_rear_before",
    workOrderId: "wo_1001_demo",
    serviceId: "svc_1001_secure",
    contractorId: "ctr_sunrise_demo",
    uploadedById: "usr_contractor_demo",
    category: "REAR",
    stage: "BEFORE",
    label: "Rear entry condition",
    isLabeled: true,
    fileName: "rear-before.jpg",
    fileKey: "demo/wo_1001/photos/rear-before.jpg",
    caption: "Rear door unsecured on arrival.",
    takenAt: "2026-03-18T09:58:00.000Z",
    metadata: { device: "iPhone 15", gps: true },
    createdAt: "2026-03-18T09:58:20.000Z"
  },
  {
    id: "pho_1002_front_before",
    workOrderId: "wo_1002_demo",
    serviceId: "svc_1002_debris",
    contractorId: "ctr_blue_demo",
    uploadedById: "usr_processor_demo",
    category: "DEBRIS",
    stage: "BEFORE",
    label: "Front debris pile",
    isLabeled: true,
    fileName: "debris-front-before.jpg",
    fileKey: "demo/wo_1002/photos/debris-front-before.jpg",
    caption: "Front pile before removal.",
    takenAt: "2026-03-16T13:10:00.000Z",
    metadata: { importedFrom: "contractor-upload" },
    createdAt: "2026-03-16T13:11:00.000Z"
  },
  {
    id: "pho_1003_front",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_winterize",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "FRONT",
    stage: "BEFORE",
    label: "Front elevation",
    isLabeled: true,
    fileName: "front.jpg",
    fileKey: "demo/wo_1003/front.jpg",
    caption: "Front elevation before service.",
    takenAt: "2026-03-16T17:42:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-16T17:42:14.000Z"
  },
  {
    id: "pho_1003_rear",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_winterize",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "REAR",
    stage: "AFTER",
    label: "Final winterization set",
    isLabeled: true,
    fileName: "rear.jpg",
    fileKey: "demo/wo_1003/rear.jpg",
    caption: "Rear utility access after winterization.",
    takenAt: "2026-03-16T18:15:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-16T18:16:00.000Z"
  },
  {
    id: "pho_1003_tagging_1",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_winterize",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "UTILITIES",
    stage: "DURING",
    label: "Fixture tagging",
    isLabeled: true,
    fileName: "fixture-tagging-1.jpg",
    fileKey: "demo/wo_1003/fixture-tagging-1.jpg",
    caption: "Tagged kitchen fixture.",
    takenAt: "2026-03-16T17:58:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-16T17:58:40.000Z"
  },
  {
    id: "pho_1003_tagging_2",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_winterize",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "UTILITIES",
    stage: "DURING",
    label: "Fixture tagging",
    isLabeled: true,
    fileName: "fixture-tagging-2.jpg",
    fileKey: "demo/wo_1003/fixture-tagging-2.jpg",
    caption: "Tagged bathroom fixture.",
    takenAt: "2026-03-16T18:00:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-16T18:00:35.000Z"
  },
  {
    id: "pho_1003_hoa_closet",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_hoa",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "INTERIOR",
    stage: "BEFORE",
    label: "Shared utility closet",
    isLabeled: true,
    fileName: "hoa-closet.jpg",
    fileKey: "demo/wo_1003/hoa-closet.jpg",
    caption: "Shared shutoff closet for HOA.",
    takenAt: "2026-03-16T17:48:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-16T17:48:25.000Z"
  },
  {
    id: "pho_1003_hoa_tag",
    workOrderId: "wo_1003_demo",
    serviceId: "svc_1003_hoa",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "UTILITIES",
    stage: "AFTER",
    label: "HOA shutoff tag close-up",
    isLabeled: true,
    fileName: "hoa-shutoff-tag.jpg",
    fileKey: "demo/wo_1003/hoa-shutoff-tag.jpg",
    caption: "Shared shutoff tagged per HOA standard.",
    takenAt: "2026-03-16T18:19:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-16T18:19:30.000Z"
  },
  {
    id: "pho_1005_board_after",
    workOrderId: "wo_1005_demo",
    serviceId: "svc_1005_board",
    contractorId: "ctr_sunrise_demo",
    uploadedById: "usr_contractor_demo",
    category: "DAMAGE",
    stage: "AFTER",
    label: "Boarded window close-up",
    isLabeled: true,
    fileName: "boarded-window-closeup.jpg",
    fileKey: "demo/wo_1005/boarded-window-closeup.jpg",
    caption: "Close-up after emergency board-up.",
    takenAt: "2026-03-17T12:41:00.000Z",
    metadata: { device: "iPhone 15" },
    createdAt: "2026-03-17T12:41:30.000Z"
  },
  {
    id: "pho_1006_before",
    workOrderId: "wo_1006_demo",
    serviceId: "svc_1006_lawn",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "FRONT",
    stage: "BEFORE",
    label: "Front lawn before",
    isLabeled: true,
    fileName: "front-lawn-before.jpg",
    fileKey: "demo/wo_1006/front-lawn-before.jpg",
    caption: "Grass height before cut.",
    takenAt: "2026-03-13T10:15:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-13T10:15:20.000Z"
  },
  {
    id: "pho_1006_completion",
    workOrderId: "wo_1006_demo",
    serviceId: "svc_1006_lawn",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "COMPLETION",
    stage: "AFTER",
    label: "Front lawn after",
    isLabeled: true,
    fileName: "completion.jpg",
    fileKey: "demo/wo_1006/completion.jpg",
    caption: "Completed grass cut.",
    takenAt: "2026-03-13T13:58:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-13T13:58:28.000Z"
  },
  {
    id: "pho_1006_rear_after",
    workOrderId: "wo_1006_demo",
    serviceId: "svc_1006_lawn",
    contractorId: "ctr_harbor_demo",
    uploadedById: "usr_contractor_demo",
    category: "REAR",
    stage: "AFTER",
    label: "Rear lawn after",
    isLabeled: true,
    fileName: "rear-lawn-after.jpg",
    fileKey: "demo/wo_1006/rear-lawn-after.jpg",
    caption: "Rear yard completed.",
    takenAt: "2026-03-13T14:00:00.000Z",
    metadata: { device: "Samsung S25" },
    createdAt: "2026-03-13T14:00:21.000Z"
  }
] ;

export const demoAttachments: DemoAttachment[] = [
  {
    id: "att_1001_scope",
    workOrderId: "wo_1001_demo",
    uploadedById: "usr_importer_demo",
    category: "IMPORT",
    fileName: "atlas-import-row.pdf",
    fileKey: "demo/wo_1001/import/atlas-import-row.pdf",
    fileType: "application/pdf",
    fileSize: 182340,
    createdAt: "2026-03-17T08:03:00.000Z"
  },
  {
    id: "att_1002_bid",
    workOrderId: "wo_1002_demo",
    uploadedById: "usr_processor_demo",
    category: "BID",
    fileName: "rebid-request.xlsx",
    fileKey: "demo/wo_1002/bid/rebid-request.xlsx",
    fileType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    fileSize: 98432,
    createdAt: "2026-03-17T07:53:00.000Z"
  },
  {
    id: "att_1003_qc",
    workOrderId: "wo_1003_demo",
    uploadedById: "usr_processor_demo",
    category: "QC",
    fileName: "qc-checklist.pdf",
    fileKey: "demo/wo_1003/qc/qc-checklist.pdf",
    fileType: "application/pdf",
    fileSize: 54321,
    createdAt: "2026-03-16T19:05:00.000Z"
  },
  {
    id: "att_1005_note",
    workOrderId: "wo_1005_demo",
    noteId: "note_1005_1",
    uploadedById: "usr_processor_demo",
    category: "REPORT",
    fileName: "revision-reference.jpg",
    fileKey: "demo/wo_1005/report/revision-reference.jpg",
    fileType: "image/jpeg",
    fileSize: 220431,
    createdAt: "2026-03-17T13:13:00.000Z"
  }
] ;

export const demoNotifications: DemoNotification[] = [
  {
    id: "ntf_1001",
    userId: "usr_coordinator_demo",
    workOrderId: "wo_1004_demo",
    type: "assignment-needed",
    title: "Ready to assign",
    body: "WO-1004 is categorized and waiting for coordinator dispatch.",
    channel: "IN_APP",
    status: "PENDING"
  },
  {
    id: "ntf_1002",
    userId: "usr_processor_demo",
    workOrderId: "wo_1003_demo",
    type: "qc-review",
    title: "QC review pending",
    body: "WO-1003 has a complete contractor submission and needs QC review.",
    channel: "IN_APP",
    status: "PENDING"
  },
  {
    id: "ntf_1003",
    userId: "usr_accountant_demo",
    workOrderId: "wo_1006_demo",
    type: "billing-ready",
    title: "Billing candidate",
    body: "WO-1006 is complete and ready to invoice Horizon.",
    channel: "IN_APP",
    status: "READ"
  }
] ;

export const demoAuditLogs: DemoAuditLog[] = [
  {
    id: "aud_1001",
    actorId: "usr_importer_demo",
    workOrderId: "wo_1001_demo",
    entityType: "WorkOrder",
    entityId: "wo_1001_demo",
    action: "CREATE",
    summary: "Imported Atlas work order WO-1001.",
    createdAt: "2026-03-17T08:00:00.000Z"
  },
  {
    id: "aud_1002",
    actorId: "usr_coordinator_demo",
    workOrderId: "wo_1001_demo",
    entityType: "WorkOrderAssignment",
    entityId: "asn_1001_1",
    action: "ASSIGN",
    summary: "Assigned Sunrise Field Services to WO-1001.",
    createdAt: "2026-03-17T09:05:00.000Z"
  },
  {
    id: "aud_1003",
    actorId: "usr_processor_demo",
    workOrderId: "wo_1005_demo",
    entityType: "WorkOrder",
    entityId: "wo_1005_demo",
    action: "STATUS_CHANGE",
    summary: "Requested revision photos for WO-1005.",
    createdAt: "2026-03-17T13:10:00.000Z"
  },
  {
    id: "aud_bid_1001_submit",
    actorId: "usr_contractor_demo",
    workOrderId: "wo_1001_demo",
    entityType: "Bid",
    entityId: "bid_1001_1",
    action: "CREATE",
    summary: "Submitted initial bid bid_1001_1 for WO-1001.",
    metadata: {
      type: "INITIAL",
      amountCents: dollars(450),
      thresholdAmountCents: dollars(750),
      requiresClientApproval: false
    },
    createdAt: "2026-03-17T09:45:00.000Z"
  },
  {
    id: "aud_bid_1001_review",
    actorId: "usr_processor_demo",
    workOrderId: "wo_1001_demo",
    entityType: "Bid",
    entityId: "bid_1001_1",
    action: "STATUS_CHANGE",
    summary: "Approved initial bid bid_1001_1 without client escalation.",
    metadata: {
      decision: "APPROVED",
      internalReviewStatus: "APPROVED"
    },
    createdAt: "2026-03-17T10:02:00.000Z"
  },
  {
    id: "aud_bid_1001_2_submit",
    actorId: "usr_contractor_demo",
    workOrderId: "wo_1001_demo",
    entityType: "Bid",
    entityId: "bid_1001_2",
    action: "CREATE",
    summary: "Submitted supplement bid bid_1001_2 for WO-1001.",
    metadata: {
      type: "SUPPLEMENT",
      amountCents: dollars(910),
      thresholdAmountCents: dollars(750),
      requiresClientApproval: true
    },
    createdAt: "2026-03-17T11:18:00.000Z"
  },
  {
    id: "aud_bid_1001_2_review",
    actorId: "usr_processor_demo",
    workOrderId: "wo_1001_demo",
    entityType: "Bid",
    entityId: "bid_1001_2",
    action: "STATUS_CHANGE",
    summary: "Approved supplement bid bid_1001_2 for client escalation.",
    metadata: {
      decision: "APPROVED",
      internalReviewStatus: "APPROVED",
      nextClientSubmissionStatus: "READY"
    },
    createdAt: "2026-03-17T11:42:00.000Z"
  },
  {
    id: "aud_bid_1001_submit_client",
    actorId: "usr_processor_demo",
    workOrderId: "wo_1001_demo",
    entityType: "Bid",
    entityId: "bid_1001_2",
    action: "STATUS_CHANGE",
    summary: "Submitted supplement bid bid_1001_2 to Atlas for approval.",
    metadata: {
      clientSubmissionStatus: "SUBMITTED",
      clientReference: "ATL-SUP-1001",
      amountCents: dollars(910)
    },
    createdAt: "2026-03-17T11:50:00.000Z"
  },
  {
    id: "aud_bid_1002_reject",
    actorId: "usr_processor_demo",
    workOrderId: "wo_1002_demo",
    entityType: "Bid",
    entityId: "bid_1002_1",
    action: "STATUS_CHANGE",
    summary: "Rejected bid bid_1002_1 and requested a rebid with dump fee breakout.",
    metadata: {
      decision: "REJECTED",
      internalReviewStatus: "REJECTED"
    },
    createdAt: "2026-03-17T07:50:00.000Z"
  },
  {
    id: "aud_bid_1002_rebid",
    actorId: "usr_processor_demo",
    workOrderId: "wo_1002_demo",
    entityType: "Bid",
    entityId: "bid_1002_2",
    action: "CREATE",
    summary: "Recorded rebid bid_1002_2 for WO-1002.",
    metadata: {
      type: "REBID",
      parentBidId: "bid_1002_1",
      amountCents: dollars(840)
    },
    createdAt: "2026-03-17T08:24:00.000Z"
  }
] ;

export const demoBillingRecords: DemoBillingRecord[] = [
  {
    id: "bil_1006",
    clientId: "clt_horizon_demo",
    workOrderId: "wo_1006_demo",
    createdById: "usr_accountant_demo",
    status: "READY_TO_INVOICE",
    subtotalCents: dollars(120),
    feesCents: dollars(30),
    deductionAmountCents: dollars(10),
    totalCents: dollars(140),
    notes: "Client retained a $10 photo compliance holdback pending monthly reconciliation.",
    dueAt: "2026-03-28T17:00:00.000Z"
  }
] ;

export const demoPayouts: DemoPayout[] = [
  {
    id: "pay_1006",
    workOrderId: "wo_1006_demo",
    contractorId: "ctr_harbor_demo",
    createdById: "usr_accountant_demo",
    status: "APPROVED",
    grossAmountCents: dollars(95),
    deductionAmountCents: dollars(10),
    amountCents: dollars(85),
    referenceNumber: "PAY-2026-0314",
    notes: "Chargeback applied for missed bagging requirement.",
    approvedAt: "2026-03-14T12:00:00.000Z"
  }
] ;

export const demoSummary = {
  workOrdersOpen: demoWorkOrders.filter((order) => !["COMPLETED", "CANCELLED"].includes(order.status)).length,
  contractorAcceptanceRate: 0.91,
  qcPassRate: 0.86,
  averageCycleDays: 3.7,
  weeklyRevenueCents: dollars(18_200),
  weeklyMarginCents: dollars(5_600)
};
