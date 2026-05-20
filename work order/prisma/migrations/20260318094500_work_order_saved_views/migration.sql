CREATE TABLE "WorkOrderSavedView" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "isSystem" BOOLEAN NOT NULL DEFAULT false,
  "isShared" BOOLEAN NOT NULL DEFAULT false,
  "filters" JSONB NOT NULL,
  "columns" JSONB NOT NULL,
  "sortBy" TEXT,
  "sortDirection" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WorkOrderSavedView_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WorkOrderSavedView_userId_createdAt_idx" ON "WorkOrderSavedView"("userId", "createdAt");
CREATE INDEX "WorkOrderSavedView_isSystem_isShared_idx" ON "WorkOrderSavedView"("isSystem", "isShared");
CREATE UNIQUE INDEX "WorkOrderSavedView_userId_name_key" ON "WorkOrderSavedView"("userId", "name");

ALTER TABLE "WorkOrderSavedView"
ADD CONSTRAINT "WorkOrderSavedView_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
