ALTER TABLE "BillingRecord"
ADD COLUMN "deductionAmountCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "notes" TEXT;

ALTER TABLE "ContractorPayout"
ADD COLUMN "grossAmountCents" INTEGER,
ADD COLUMN "deductionAmountCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "notes" TEXT;

UPDATE "ContractorPayout"
SET "grossAmountCents" = "amountCents"
WHERE "grossAmountCents" IS NULL;
