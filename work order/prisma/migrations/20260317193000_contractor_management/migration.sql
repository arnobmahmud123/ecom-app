ALTER TABLE "Contractor"
ADD COLUMN     "ratingAverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "ratingCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "onTimeRate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "qcPassRate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "callbackRate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "maxActiveAssignments" INTEGER NOT NULL DEFAULT 8,
ADD COLUMN     "acceptsRushOrders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "acceptsOccupiedProperties" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ContractorComplianceDocument"
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "notes" TEXT;

CREATE TABLE "ContractorServiceCategory" (
    "id" TEXT NOT NULL,
    "contractorId" TEXT NOT NULL,
    "serviceType" "ServiceType" NOT NULL,
    "proficiency" INTEGER NOT NULL DEFAULT 80,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContractorServiceCategory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ContractorServiceCategory_contractorId_serviceType_key" ON "ContractorServiceCategory"("contractorId", "serviceType");
CREATE INDEX "ContractorServiceCategory_serviceType_idx" ON "ContractorServiceCategory"("serviceType");

ALTER TABLE "ContractorServiceCategory"
ADD CONSTRAINT "ContractorServiceCategory_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
