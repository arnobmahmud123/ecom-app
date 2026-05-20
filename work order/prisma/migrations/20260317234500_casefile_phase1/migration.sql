CREATE TYPE "WorkOrderNoteKind" AS ENUM ('NOTE', 'MESSAGE', 'SYSTEM');
CREATE TYPE "MediaStage" AS ENUM ('BEFORE', 'DURING', 'AFTER');
CREATE TYPE "WorkOrderServiceStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETE', 'BLOCKED', 'QC_FLAGGED', 'SKIPPED');
CREATE TYPE "WorkOrderCompletionState" AS ENUM ('NOT_STARTED', 'PARTIAL', 'COMPLETE', 'NEEDS_REVISION');
CREATE TYPE "WorkOrderTaskStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETE', 'CANCELLED');
CREATE TYPE "WorkOrderTaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "ClientSyncType" AS ENUM ('STATUS_UPDATE', 'PHOTO_PACKET', 'BID_SUBMISSION', 'INVOICE_SUBMISSION', 'RESULT_EXPORT', 'MANUAL_RESUBMIT');
CREATE TYPE "ClientSyncStatus" AS ENUM ('QUEUED', 'PROCESSING', 'SUCCEEDED', 'FAILED');
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'READY', 'SUBMITTED', 'PARTIALLY_PAID', 'PAID', 'VOID');

ALTER TABLE "WorkOrder"
ADD COLUMN "coordinatorId" TEXT,
ADD COLUMN "propertyReference" TEXT,
ADD COLUMN "etaAt" TIMESTAMP(3);

ALTER TABLE "WorkOrderNote"
ADD COLUMN "parentId" TEXT,
ADD COLUMN "subject" TEXT,
ADD COLUMN "kind" "WorkOrderNoteKind" NOT NULL DEFAULT 'NOTE';

ALTER TABLE "Photo"
ADD COLUMN "serviceId" TEXT,
ADD COLUMN "stage" "MediaStage",
ADD COLUMN "label" TEXT,
ADD COLUMN "isLabeled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "metadata" JSONB,
ADD COLUMN "movedAt" TIMESTAMP(3);

CREATE TABLE "WorkOrderService" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "serviceType" "ServiceType" NOT NULL,
  "serviceName" TEXT NOT NULL,
  "instructions" TEXT,
  "measurements" JSONB,
  "quantity" DOUBLE PRECISION,
  "unit" TEXT,
  "notes" TEXT,
  "status" "WorkOrderServiceStatus" NOT NULL DEFAULT 'PENDING',
  "bidAmountCents" INTEGER,
  "clientAmountCents" INTEGER,
  "contractorAmountCents" INTEGER,
  "completionState" "WorkOrderCompletionState" NOT NULL DEFAULT 'NOT_STARTED',
  "officeResults" JSONB,
  "fieldResults" JSONB,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkOrderService_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrderServicePhotoRequirement" (
  "id" TEXT NOT NULL,
  "serviceId" TEXT NOT NULL,
  "stage" "MediaStage" NOT NULL,
  "label" TEXT NOT NULL,
  "required" BOOLEAN NOT NULL DEFAULT true,
  "minCount" INTEGER NOT NULL DEFAULT 1,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkOrderServicePhotoRequirement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrderTask" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "assignedToId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" "WorkOrderTaskStatus" NOT NULL DEFAULT 'OPEN',
  "priority" "WorkOrderTaskPriority" NOT NULL DEFAULT 'MEDIUM',
  "dueAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkOrderTask_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrderDocument" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "serviceId" TEXT,
  "uploadedById" TEXT NOT NULL,
  "category" "AttachmentCategory" NOT NULL DEFAULT 'DOCUMENT',
  "visibility" "NoteVisibility" NOT NULL DEFAULT 'INTERNAL',
  "label" TEXT,
  "fileName" TEXT NOT NULL,
  "fileKey" TEXT NOT NULL,
  "fileType" TEXT,
  "fileSize" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkOrderDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClientSyncLog" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "initiatedById" TEXT,
  "type" "ClientSyncType" NOT NULL,
  "status" "ClientSyncStatus" NOT NULL DEFAULT 'QUEUED',
  "requestSummary" JSONB,
  "responseSummary" JSONB,
  "exportReference" TEXT,
  "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "errorSummary" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClientSyncLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PropertyHistoryEvent" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT,
  "relatedWorkOrderId" TEXT,
  "propertyReference" TEXT,
  "referenceNumber" TEXT,
  "eventType" TEXT NOT NULL,
  "serviceType" "ServiceType",
  "status" "WorkOrderStatus",
  "contractorId" TEXT,
  "summary" TEXT NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PropertyHistoryEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Invoice" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "createdById" TEXT,
  "invoiceNumber" TEXT,
  "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
  "subtotalCents" INTEGER NOT NULL,
  "feesCents" INTEGER NOT NULL DEFAULT 0,
  "deductionAmountCents" INTEGER NOT NULL DEFAULT 0,
  "totalCents" INTEGER NOT NULL,
  "notes" TEXT,
  "submittedAt" TIMESTAMP(3),
  "dueAt" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WorkOrder_propertyReference_createdAt_idx" ON "WorkOrder"("propertyReference", "createdAt");
CREATE INDEX "WorkOrderNote_workOrderId_createdAt_idx" ON "WorkOrderNote"("workOrderId", "createdAt");
CREATE INDEX "WorkOrderNote_parentId_idx" ON "WorkOrderNote"("parentId");
CREATE INDEX "Photo_serviceId_stage_idx" ON "Photo"("serviceId", "stage");
CREATE INDEX "WorkOrderService_workOrderId_sortOrder_idx" ON "WorkOrderService"("workOrderId", "sortOrder");
CREATE INDEX "WorkOrderServicePhotoRequirement_serviceId_stage_idx" ON "WorkOrderServicePhotoRequirement"("serviceId", "stage");
CREATE INDEX "WorkOrderTask_workOrderId_status_idx" ON "WorkOrderTask"("workOrderId", "status");
CREATE INDEX "WorkOrderDocument_workOrderId_category_idx" ON "WorkOrderDocument"("workOrderId", "category");
CREATE INDEX "WorkOrderDocument_serviceId_idx" ON "WorkOrderDocument"("serviceId");
CREATE INDEX "ClientSyncLog_workOrderId_attemptedAt_idx" ON "ClientSyncLog"("workOrderId", "attemptedAt");
CREATE INDEX "PropertyHistoryEvent_propertyReference_createdAt_idx" ON "PropertyHistoryEvent"("propertyReference", "createdAt");
CREATE INDEX "PropertyHistoryEvent_workOrderId_createdAt_idx" ON "PropertyHistoryEvent"("workOrderId", "createdAt");
CREATE INDEX "Invoice_clientId_status_idx" ON "Invoice"("clientId", "status");
CREATE INDEX "Invoice_workOrderId_status_idx" ON "Invoice"("workOrderId", "status");

ALTER TABLE "WorkOrder"
ADD CONSTRAINT "WorkOrder_coordinatorId_fkey"
FOREIGN KEY ("coordinatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "WorkOrderNote"
ADD CONSTRAINT "WorkOrderNote_parentId_fkey"
FOREIGN KEY ("parentId") REFERENCES "WorkOrderNote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Photo"
ADD CONSTRAINT "Photo_serviceId_fkey"
FOREIGN KEY ("serviceId") REFERENCES "WorkOrderService"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "WorkOrderService"
ADD CONSTRAINT "WorkOrderService_workOrderId_fkey"
FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkOrderServicePhotoRequirement"
ADD CONSTRAINT "WorkOrderServicePhotoRequirement_serviceId_fkey"
FOREIGN KEY ("serviceId") REFERENCES "WorkOrderService"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkOrderTask"
ADD CONSTRAINT "WorkOrderTask_workOrderId_fkey"
FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkOrderTask"
ADD CONSTRAINT "WorkOrderTask_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WorkOrderTask"
ADD CONSTRAINT "WorkOrderTask_assignedToId_fkey"
FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "WorkOrderDocument"
ADD CONSTRAINT "WorkOrderDocument_workOrderId_fkey"
FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkOrderDocument"
ADD CONSTRAINT "WorkOrderDocument_serviceId_fkey"
FOREIGN KEY ("serviceId") REFERENCES "WorkOrderService"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "WorkOrderDocument"
ADD CONSTRAINT "WorkOrderDocument_uploadedById_fkey"
FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ClientSyncLog"
ADD CONSTRAINT "ClientSyncLog_workOrderId_fkey"
FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClientSyncLog"
ADD CONSTRAINT "ClientSyncLog_initiatedById_fkey"
FOREIGN KEY ("initiatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PropertyHistoryEvent"
ADD CONSTRAINT "PropertyHistoryEvent_workOrderId_fkey"
FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PropertyHistoryEvent"
ADD CONSTRAINT "PropertyHistoryEvent_relatedWorkOrderId_fkey"
FOREIGN KEY ("relatedWorkOrderId") REFERENCES "WorkOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PropertyHistoryEvent"
ADD CONSTRAINT "PropertyHistoryEvent_contractorId_fkey"
FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Invoice"
ADD CONSTRAINT "Invoice_workOrderId_fkey"
FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Invoice"
ADD CONSTRAINT "Invoice_clientId_fkey"
FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Invoice"
ADD CONSTRAINT "Invoice_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
