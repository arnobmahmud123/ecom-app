-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('INVITED', 'ACTIVE', 'SUSPENDED');
CREATE TYPE "ClientStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');
CREATE TYPE "ContractorStatus" AS ENUM ('PENDING_ONBOARDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE');
CREATE TYPE "WorkOrderStatus" AS ENUM (
  'IMPORTED',
  'IN_REVIEW',
  'CATEGORIZED',
  'READY_TO_ASSIGN',
  'ASSIGNED',
  'ACCEPTED',
  'IN_FIELD',
  'SUBMITTED',
  'REBID_REQUIRED',
  'REVISION_REQUIRED',
  'QC_REVIEW',
  'QC_APPROVED',
  'CLIENT_SUBMITTED',
  'COMPLETED',
  'CANCELLED',
  'ON_HOLD'
);
CREATE TYPE "AssignmentStatus" AS ENUM ('OFFERED', 'ACCEPTED', 'DECLINED', 'REASSIGNED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'RUSH', 'EMERGENCY');
CREATE TYPE "ServiceType" AS ENUM (
  'INITIAL_SECURE',
  'DEBRIS_REMOVAL',
  'WINTERIZATION',
  'GRASS_CUT',
  'REPAIR',
  'RECURRING_MAINTENANCE',
  'INSPECTION',
  'QA_REVIEW',
  'OTHER'
);
CREATE TYPE "OccupancyStatus" AS ENUM ('OCCUPIED', 'VACANT', 'UNKNOWN');
CREATE TYPE "PropertyType" AS ENUM ('SINGLE_FAMILY', 'MULTI_FAMILY', 'CONDO', 'COMMERCIAL', 'LAND', 'OTHER');
CREATE TYPE "NoteVisibility" AS ENUM ('INTERNAL', 'CLIENT', 'CONTRACTOR');
CREATE TYPE "AttachmentCategory" AS ENUM ('DOCUMENT', 'INVOICE', 'SCOPE', 'BID', 'QC', 'REPORT', 'IMPORT', 'OTHER');
CREATE TYPE "PhotoCategory" AS ENUM ('FRONT', 'REAR', 'STREET', 'ADDRESS', 'DAMAGE', 'DEBRIS', 'COMPLETION', 'UTILITIES', 'INTERIOR', 'OTHER');
CREATE TYPE "BidType" AS ENUM ('INITIAL', 'REBID', 'SUPPLEMENT');
CREATE TYPE "BidStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REVISED');
CREATE TYPE "QCStatus" AS ENUM ('PENDING', 'PASSED', 'FAILED', 'NEEDS_REVISION');
CREATE TYPE "BillingStatus" AS ENUM ('DRAFT', 'READY_TO_INVOICE', 'INVOICED', 'PARTIALLY_PAID', 'PAID', 'VOID');
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'APPROVED', 'SCHEDULED', 'PAID', 'ON_HOLD', 'VOID');
CREATE TYPE "NotificationChannel" AS ENUM ('IN_APP', 'EMAIL', 'SMS');
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'READ');
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE', 'ASSIGN', 'UNASSIGN', 'LOGIN', 'EXPORT');
CREATE TYPE "BusinessRuleType" AS ENUM ('SLA', 'PHOTO_REQUIREMENT', 'BID_THRESHOLD', 'AUTO_ASSIGN', 'QC_CHECKLIST', 'CUSTOM_FIELD');
CREATE TYPE "ImportSource" AS ENUM ('MANUAL', 'CSV', 'API', 'EMAIL');
CREATE TYPE "ImportBatchStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'COMPLETED_WITH_ERRORS', 'FAILED');
CREATE TYPE "ContractorDocumentType" AS ENUM ('W9', 'INSURANCE', 'BACKGROUND_CHECK', 'LICENSE', 'OTHER');
CREATE TYPE "DocumentStatus" AS ENUM ('VALID', 'EXPIRING', 'EXPIRED', 'MISSING');

-- CreateTable
CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "passwordHash" TEXT,
  "phone" TEXT,
  "avatarUrl" TEXT,
  "status" "UserStatus" NOT NULL DEFAULT 'INVITED',
  "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Role" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "isSystem" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Permission" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT,
  CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserRole" (
  "userId" TEXT NOT NULL,
  "roleId" TEXT NOT NULL,
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId", "roleId")
);

CREATE TABLE "RolePermission" (
  "roleId" TEXT NOT NULL,
  "permissionId" TEXT NOT NULL,
  CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId", "permissionId")
);

CREATE TABLE "UserPermission" (
  "userId" TEXT NOT NULL,
  "permissionId" TEXT NOT NULL,
  "granted" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "UserPermission_pkey" PRIMARY KEY ("userId", "permissionId")
);

CREATE TABLE "Client" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "status" "ClientStatus" NOT NULL DEFAULT 'ACTIVE',
  "primaryContactName" TEXT,
  "primaryContactEmail" TEXT,
  "billingEmail" TEXT,
  "phone" TEXT,
  "requiresQc" BOOLEAN NOT NULL DEFAULT true,
  "defaultDueDays" INTEGER NOT NULL DEFAULT 5,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClientBusinessRule" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "ruleType" "BusinessRuleType" NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "config" JSONB NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClientBusinessRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClientMembership" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClientMembership_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Contractor" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "companyName" TEXT NOT NULL,
  "contactName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "status" "ContractorStatus" NOT NULL DEFAULT 'PENDING_ONBOARDING',
  "city" TEXT,
  "stateCode" TEXT,
  "postalCode" TEXT,
  "score" INTEGER NOT NULL DEFAULT 80,
  "averageTurnaroundHours" INTEGER,
  "isPreferred" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Contractor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContractorCoverageArea" (
  "id" TEXT NOT NULL,
  "contractorId" TEXT NOT NULL,
  "stateCode" TEXT NOT NULL,
  "county" TEXT,
  "postalCode" TEXT,
  CONSTRAINT "ContractorCoverageArea_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContractorComplianceDocument" (
  "id" TEXT NOT NULL,
  "contractorId" TEXT NOT NULL,
  "type" "ContractorDocumentType" NOT NULL,
  "status" "DocumentStatus" NOT NULL DEFAULT 'VALID',
  "fileName" TEXT NOT NULL,
  "fileKey" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContractorComplianceDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ImportBatch" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "source" "ImportSource" NOT NULL DEFAULT 'CSV',
  "fileName" TEXT NOT NULL,
  "status" "ImportBatchStatus" NOT NULL DEFAULT 'QUEUED',
  "totalRecords" INTEGER NOT NULL DEFAULT 0,
  "successfulRecords" INTEGER NOT NULL DEFAULT 0,
  "failedRecords" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "errorSummary" JSONB,
  CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrder" (
  "id" TEXT NOT NULL,
  "orderNumber" TEXT NOT NULL,
  "externalRef" TEXT,
  "clientId" TEXT NOT NULL,
  "importBatchId" TEXT,
  "createdById" TEXT,
  "importedById" TEXT,
  "processorId" TEXT,
  "currentContractorId" TEXT,
  "address1" TEXT NOT NULL,
  "address2" TEXT,
  "city" TEXT NOT NULL,
  "stateCode" TEXT NOT NULL,
  "postalCode" TEXT NOT NULL,
  "country" TEXT NOT NULL DEFAULT 'US',
  "propertyType" "PropertyType" NOT NULL DEFAULT 'SINGLE_FAMILY',
  "occupancyStatus" "OccupancyStatus" NOT NULL DEFAULT 'UNKNOWN',
  "serviceType" "ServiceType" NOT NULL,
  "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
  "status" "WorkOrderStatus" NOT NULL DEFAULT 'IMPORTED',
  "loanNumber" TEXT,
  "clientDueDate" TIMESTAMP(3),
  "contractorDueDate" TIMESTAMP(3),
  "estimatedAmountCents" INTEGER,
  "approvedAmountCents" INTEGER,
  "invoicedAmountCents" INTEGER,
  "payoutAmountCents" INTEGER,
  "instructions" TEXT,
  "clientMetadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "latestSubmissionAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "finalSubmittedAt" TIMESTAMP(3),
  CONSTRAINT "WorkOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrderAssignment" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "contractorId" TEXT NOT NULL,
  "assignedById" TEXT NOT NULL,
  "sequence" INTEGER NOT NULL,
  "status" "AssignmentStatus" NOT NULL DEFAULT 'OFFERED',
  "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "acceptedAt" TIMESTAMP(3),
  "dueAt" TIMESTAMP(3),
  "message" TEXT,
  "reason" TEXT,
  CONSTRAINT "WorkOrderAssignment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrderStatusHistory" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "changedById" TEXT,
  "fromStatus" "WorkOrderStatus",
  "toStatus" "WorkOrderStatus" NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkOrderStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkOrderNote" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "visibility" "NoteVisibility" NOT NULL DEFAULT 'INTERNAL',
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkOrderNote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Attachment" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT,
  "noteId" TEXT,
  "uploadedById" TEXT NOT NULL,
  "category" "AttachmentCategory" NOT NULL DEFAULT 'DOCUMENT',
  "fileName" TEXT NOT NULL,
  "fileKey" TEXT NOT NULL,
  "fileType" TEXT,
  "fileSize" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Photo" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "contractorId" TEXT,
  "uploadedById" TEXT,
  "category" "PhotoCategory" NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileKey" TEXT NOT NULL,
  "caption" TEXT,
  "takenAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Bid" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "contractorId" TEXT NOT NULL,
  "createdById" TEXT,
  "reviewedById" TEXT,
  "type" "BidType" NOT NULL DEFAULT 'INITIAL',
  "status" "BidStatus" NOT NULL DEFAULT 'DRAFT',
  "amountCents" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "reason" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "Bid_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BidLineItem" (
  "id" TEXT NOT NULL,
  "bidId" TEXT NOT NULL,
  "lineCode" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "unitPriceCents" INTEGER NOT NULL,
  "totalPriceCents" INTEGER NOT NULL,
  CONSTRAINT "BidLineItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "QCReview" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "reviewerId" TEXT NOT NULL,
  "status" "QCStatus" NOT NULL DEFAULT 'PENDING',
  "score" INTEGER,
  "summary" TEXT,
  "checklist" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QCReview_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BillingRecord" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "createdById" TEXT,
  "invoiceNumber" TEXT,
  "status" "BillingStatus" NOT NULL DEFAULT 'DRAFT',
  "subtotalCents" INTEGER NOT NULL,
  "feesCents" INTEGER NOT NULL DEFAULT 0,
  "totalCents" INTEGER NOT NULL,
  "billedAt" TIMESTAMP(3),
  "dueAt" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BillingRecord_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContractorPayout" (
  "id" TEXT NOT NULL,
  "workOrderId" TEXT NOT NULL,
  "contractorId" TEXT NOT NULL,
  "createdById" TEXT,
  "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
  "amountCents" INTEGER NOT NULL,
  "referenceNumber" TEXT,
  "approvedAt" TIMESTAMP(3),
  "scheduledAt" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContractorPayout_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "workOrderId" TEXT,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "channel" "NotificationChannel" NOT NULL DEFAULT 'IN_APP',
  "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
  "payload" JSONB,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "workOrderId" TEXT,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "action" "AuditAction" NOT NULL,
  "summary" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Account" (
  "userId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL,
  "refresh_token" TEXT,
  "access_token" TEXT,
  "expires_at" INTEGER,
  "token_type" TEXT,
  "scope" TEXT,
  "id_token" TEXT,
  "session_state" TEXT,
  CONSTRAINT "Account_pkey" PRIMARY KEY ("provider", "providerAccountId")
);

CREATE TABLE "Session" (
  "sessionToken" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "expires" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("sessionToken")
);

CREATE TABLE "VerificationToken" (
  "identifier" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "expires" TIMESTAMP(3) NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Role_code_key" ON "Role"("code");
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");
CREATE UNIQUE INDEX "Client_code_key" ON "Client"("code");
CREATE UNIQUE INDEX "Client_slug_key" ON "Client"("slug");
CREATE INDEX "ClientBusinessRule_clientId_ruleType_idx" ON "ClientBusinessRule"("clientId", "ruleType");
CREATE UNIQUE INDEX "ClientMembership_clientId_userId_label_key" ON "ClientMembership"("clientId", "userId", "label");
CREATE UNIQUE INDEX "Contractor_userId_key" ON "Contractor"("userId");
CREATE UNIQUE INDEX "Contractor_email_key" ON "Contractor"("email");
CREATE INDEX "ContractorCoverageArea_contractorId_stateCode_idx" ON "ContractorCoverageArea"("contractorId", "stateCode");
CREATE INDEX "ContractorComplianceDocument_contractorId_type_idx" ON "ContractorComplianceDocument"("contractorId", "type");
CREATE UNIQUE INDEX "WorkOrder_orderNumber_key" ON "WorkOrder"("orderNumber");
CREATE INDEX "WorkOrder_clientId_status_idx" ON "WorkOrder"("clientId", "status");
CREATE INDEX "WorkOrder_currentContractorId_status_idx" ON "WorkOrder"("currentContractorId", "status");
CREATE INDEX "WorkOrder_serviceType_stateCode_idx" ON "WorkOrder"("serviceType", "stateCode");
CREATE UNIQUE INDEX "WorkOrderAssignment_workOrderId_sequence_key" ON "WorkOrderAssignment"("workOrderId", "sequence");
CREATE INDEX "WorkOrderAssignment_contractorId_status_idx" ON "WorkOrderAssignment"("contractorId", "status");
CREATE INDEX "WorkOrderStatusHistory_workOrderId_createdAt_idx" ON "WorkOrderStatusHistory"("workOrderId", "createdAt");
CREATE INDEX "Attachment_workOrderId_category_idx" ON "Attachment"("workOrderId", "category");
CREATE INDEX "Photo_workOrderId_category_idx" ON "Photo"("workOrderId", "category");
CREATE INDEX "Bid_workOrderId_status_idx" ON "Bid"("workOrderId", "status");
CREATE INDEX "QCReview_workOrderId_status_idx" ON "QCReview"("workOrderId", "status");
CREATE INDEX "BillingRecord_clientId_status_idx" ON "BillingRecord"("clientId", "status");
CREATE INDEX "ContractorPayout_contractorId_status_idx" ON "ContractorPayout"("contractorId", "status");
CREATE INDEX "Notification_userId_status_idx" ON "Notification"("userId", "status");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
CREATE INDEX "AuditLog_workOrderId_createdAt_idx" ON "AuditLog"("workOrderId", "createdAt");
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPermission" ADD CONSTRAINT "UserPermission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPermission" ADD CONSTRAINT "UserPermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClientBusinessRule" ADD CONSTRAINT "ClientBusinessRule_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClientMembership" ADD CONSTRAINT "ClientMembership_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClientMembership" ADD CONSTRAINT "ClientMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Contractor" ADD CONSTRAINT "Contractor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ContractorCoverageArea" ADD CONSTRAINT "ContractorCoverageArea_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContractorComplianceDocument" ADD CONSTRAINT "ContractorComplianceDocument_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_importedById_fkey" FOREIGN KEY ("importedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_processorId_fkey" FOREIGN KEY ("processorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_currentContractorId_fkey" FOREIGN KEY ("currentContractorId") REFERENCES "Contractor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkOrderAssignment" ADD CONSTRAINT "WorkOrderAssignment_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkOrderAssignment" ADD CONSTRAINT "WorkOrderAssignment_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WorkOrderAssignment" ADD CONSTRAINT "WorkOrderAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WorkOrderStatusHistory" ADD CONSTRAINT "WorkOrderStatusHistory_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkOrderStatusHistory" ADD CONSTRAINT "WorkOrderStatusHistory_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WorkOrderNote" ADD CONSTRAINT "WorkOrderNote_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkOrderNote" ADD CONSTRAINT "WorkOrderNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "WorkOrderNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "BidLineItem" ADD CONSTRAINT "BidLineItem_bidId_fkey" FOREIGN KEY ("bidId") REFERENCES "Bid"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QCReview" ADD CONSTRAINT "QCReview_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QCReview" ADD CONSTRAINT "QCReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BillingRecord" ADD CONSTRAINT "BillingRecord_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BillingRecord" ADD CONSTRAINT "BillingRecord_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BillingRecord" ADD CONSTRAINT "BillingRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ContractorPayout" ADD CONSTRAINT "ContractorPayout_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ContractorPayout" ADD CONSTRAINT "ContractorPayout_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ContractorPayout" ADD CONSTRAINT "ContractorPayout_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "WorkOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
