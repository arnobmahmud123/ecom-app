CREATE TYPE "BidInternalReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED');

CREATE TYPE "BidClientSubmissionStatus" AS ENUM ('NOT_REQUIRED', 'READY', 'SUBMITTED', 'APPROVED', 'REJECTED');

ALTER TABLE "Bid"
ADD COLUMN "parentBidId" TEXT,
ADD COLUMN "internalReviewStatus" "BidInternalReviewStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "clientSubmissionStatus" "BidClientSubmissionStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
ADD COLUMN "internalReviewNote" TEXT,
ADD COLUMN "clientSubmissionNote" TEXT,
ADD COLUMN "thresholdAmountCents" INTEGER,
ADD COLUMN "requiresClientApproval" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "clientReference" TEXT,
ADD COLUMN "clientSubmittedAt" TIMESTAMP(3),
ADD COLUMN "clientRespondedAt" TIMESTAMP(3),
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Bid"
SET "internalReviewStatus" = CASE
  WHEN "status" = 'APPROVED' THEN 'APPROVED'::"BidInternalReviewStatus"
  WHEN "status" = 'REJECTED' THEN 'REJECTED'::"BidInternalReviewStatus"
  WHEN "status" = 'REVISED' THEN 'CHANGES_REQUESTED'::"BidInternalReviewStatus"
  ELSE 'PENDING'::"BidInternalReviewStatus"
END;

ALTER TABLE "BidLineItem"
ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Bid_parentBidId_idx" ON "Bid"("parentBidId");
CREATE INDEX "Bid_clientSubmissionStatus_internalReviewStatus_idx" ON "Bid"("clientSubmissionStatus", "internalReviewStatus");

ALTER TABLE "Bid"
ADD CONSTRAINT "Bid_parentBidId_fkey" FOREIGN KEY ("parentBidId") REFERENCES "Bid"("id") ON DELETE SET NULL ON UPDATE CASCADE;
