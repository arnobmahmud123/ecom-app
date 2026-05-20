import { createHash } from "node:crypto";

import pLimit from "p-limit";
import { Prisma, ProductType } from "@prisma/client";
import type { MedicineCatalog, MedicineFieldSource, PrismaClient } from "@prisma/client";

import { trackedMedicineFields, type TrackedMedicineField } from "@/lib/catalog/normalize";
import {
  buildMedicineCanonicalName,
  buildMedicineSearchDocument,
  buildMedicineSlug,
  makeNormalizedIdentity,
  normalizeCatalogText,
} from "@/lib/catalog/normalize";
import { findCatalogDuplicate, summarizeCatalogChanges } from "@/lib/catalog/dedupe";
import { isStorefrontSafeMedicineImageUrl } from "@/lib/images/medicine-image";
import type { ImportAdapter, StructuredMedicineRecord } from "@/lib/import/adapter";
import { aroggaAdapter } from "@/lib/import/adapters/arogga";
import { bangladeshManufacturerAdapters } from "@/lib/import/adapters/bangladesh-manufacturers";
import { medexAdapter } from "@/lib/import/adapters/medex";
import { openFdaAdapter } from "@/lib/import/adapters/openfda";
import { prisma } from "@/lib/prisma";

const adapterRegistry: Partial<Record<StructuredMedicineRecord["source"], ImportAdapter>> = {
  MEDEX: medexAdapter,
  AROGGA: aroggaAdapter,
  OPENFDA: openFdaAdapter,
  ...bangladeshManufacturerAdapters,
};

const queueableRawStatuses = ["QUEUED", "RETRY_PENDING"];
const maxPublishBatchSize = 100;

type PrismaLike = PrismaClient | Prisma.TransactionClient;

type QueueMedicineImportOptions = {
  source: StructuredMedicineRecord["source"];
  urls: string[];
  createdById?: string;
  importKind?: string;
  batchSize?: number;
  maxAttempts?: number;
};

type ProcessMedicineImportOptions = {
  jobId: string;
  maxConcurrency?: number;
  delayMs?: number;
  limit?: number;
};

type RunMedicineImportToCompletionOptions = QueueMedicineImportOptions & {
  maxConcurrency?: number;
  delayMs?: number;
};

type ReviewMedicineStagingOptions = {
  recordIds: string[];
  action: "APPROVE" | "REJECT" | "MARK_DUPLICATE" | "MERGE";
  actorId: string;
  notes?: string;
  duplicateMedicineId?: string;
  mergeTargetMedicineId?: string;
};

type PublishMedicineStagingOptions = {
  actorId: string;
  jobId?: string;
  recordIds?: string[];
};

type RollbackMedicineJobOptions = {
  jobId: string;
  actorId: string;
};

type MedicineSnapshot = {
  id: string;
  manufacturerId: string;
  genericId: string;
  brandId: string | null;
  legacyProductId: string | null;
  canonicalName: string;
  slug: string;
  duplicateKey: string;
  normalizedBrandName: string;
  normalizedGenericName: string;
  normalizedStrength: string | null;
  normalizedDosageForm: string | null;
  normalizedManufacturerName: string;
  strength: string | null;
  dosageForm: string | null;
  packSize: string | null;
  description: string | null;
  indications: string | null;
  pharmacology: string | null;
  dosageAdministration: string | null;
  contraindications: string | null;
  interactions: string | null;
  pregnancyLactation: string | null;
  precautionsWarnings: string | null;
  therapeuticClass: string | null;
  storageConditions: string | null;
  prescriptionRequired: boolean;
  type: ProductType;
  searchDocument: string | null;
  sourceChecksum: string | null;
  lastImportJobId: string | null;
  lastSourceSyncedAt: string | null;
  publishedAt: string | null;
  price: {
    currency: string;
    mrp: string | null;
    salePrice: string | null;
    purchasePrice: string | null;
    priceSource: string | null;
    effectiveAt: string | null;
  } | null;
  inventory: {
    sku: string | null;
    barcode: string | null;
    onHand: number;
    reserved: number;
    reorderThreshold: number;
    stockStatus: string;
  } | null;
  images: Array<{
    imageUrl: string;
    sourceUrl: string | null;
    altText: string | null;
    isPrimary: boolean;
    isFallback: boolean;
    approvedAt: string | null;
  }>;
};

export function determineRollbackMode(beforeData: MedicineSnapshot | null) {
  return beforeData ? "RESTORE" : "UNPUBLISH";
}

type StagingDraft = {
  source: string;
  sourceUrl: string;
  sourceExternalId?: string;
  duplicateKey: string;
  normalizedBrandName: string;
  normalizedGenericName: string;
  normalizedStrength?: string;
  normalizedDosageForm?: string;
  normalizedManufacturerName: string;
  brandName: string;
  genericName: string;
  manufacturerName: string;
  strength?: string;
  dosageForm?: string;
  packSize?: string;
  description?: string;
  indications?: string;
  pharmacology?: string;
  dosageAdministration?: string;
  contraindications?: string;
  interactions?: string;
  pregnancyLactation?: string;
  precautionsWarnings?: string;
  therapeuticClass?: string;
  storageConditions?: string;
  prescriptionRequired: boolean;
  searchDocument: string;
  sourceChecksum: string;
  rawPayload: Prisma.InputJsonValue;
  imageUrls: string[];
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function makeQueueKey(jobId: string, source: string, sourceUrl: string) {
  return hashValue(`${jobId}:${source}:${sourceUrl}`);
}

export function computeRetryDelayMs(attemptNumber: number) {
  return Math.min(30 * 60 * 1000, Math.max(60_000, 2 ** Math.max(attemptNumber - 1, 0) * 60_000));
}

export function buildStagingDraft(record: StructuredMedicineRecord): StagingDraft {
  const brandName = record.brandName?.trim() || record.genericName?.trim() || "Unknown brand";
  const genericName = record.genericName?.trim() || "Unknown generic";
  const manufacturerName = record.companyName?.trim() || "Unknown manufacturer";
  const prescriptionRequired = inferPrescriptionRequired(record);
  const identity = makeNormalizedIdentity({
    brandName,
    genericName,
    strength: record.strength,
    dosageForm: record.dosageForm,
    manufacturerName,
  });
  const imageUrls = extractImageUrls(record);

  const searchDocument = buildMedicineSearchDocument([
    brandName,
    genericName,
    manufacturerName,
    record.strength,
    record.dosageForm,
    record.packAndPrice,
    record.description,
    record.indications,
    record.pharmacology,
    record.dosageAdministration,
    record.therapeuticClass,
    prescriptionRequired,
  ]);

  const payload = {
    source: record.source,
    sourceUrl: record.sourceUrl,
    sourceExternalId: record.sourceExternalId,
    brandName,
    genericName,
    manufacturerName,
    strength: record.strength?.trim() || undefined,
    dosageForm: record.dosageForm?.trim() || undefined,
    packSize: record.packAndPrice?.trim() || undefined,
    description: record.description?.trim() || undefined,
    indications: record.indications?.trim() || undefined,
    pharmacology: record.pharmacology?.trim() || undefined,
    dosageAdministration: record.dosageAdministration?.trim() || undefined,
    contraindications: record.contraindications?.trim() || undefined,
    interactions: record.interactions?.trim() || undefined,
    pregnancyLactation: record.pregnancyLactation?.trim() || undefined,
    precautionsWarnings: record.precautionsWarnings?.trim() || undefined,
    therapeuticClass: record.therapeuticClass?.trim() || undefined,
    storageConditions: record.storageConditions?.trim() || undefined,
    prescriptionRequired,
    imageUrls,
    raw: record.raw,
  };

  return {
    source: record.source,
    sourceUrl: record.sourceUrl,
    sourceExternalId: record.sourceExternalId,
    ...identity,
    brandName,
    genericName,
    manufacturerName,
    strength: record.strength?.trim() || undefined,
    dosageForm: record.dosageForm?.trim() || undefined,
    packSize: record.packAndPrice?.trim() || undefined,
    description: record.description?.trim() || undefined,
    indications: record.indications?.trim() || undefined,
    pharmacology: record.pharmacology?.trim() || undefined,
    dosageAdministration: record.dosageAdministration?.trim() || undefined,
    contraindications: record.contraindications?.trim() || undefined,
    interactions: record.interactions?.trim() || undefined,
    pregnancyLactation: record.pregnancyLactation?.trim() || undefined,
    precautionsWarnings: record.precautionsWarnings?.trim() || undefined,
    therapeuticClass: record.therapeuticClass?.trim() || undefined,
    storageConditions: record.storageConditions?.trim() || undefined,
    prescriptionRequired,
    searchDocument,
    sourceChecksum: hashValue(JSON.stringify(payload)),
    rawPayload: {
      ...record.raw,
      imageUrls,
      imageUrl: imageUrls[0] ?? null,
    } as Prisma.InputJsonValue,
    imageUrls,
  };
}

export async function queueMedicineImportJob(options: QueueMedicineImportOptions) {
  const uniqueUrls = [...new Set(options.urls.map((url) => url.trim()).filter(Boolean))];
  if (!uniqueUrls.length) {
    throw new Error("At least one source URL is required.");
  }

  const job = await prisma.medicineImportJob.create({
    data: {
      source: options.source,
      importKind: options.importKind ?? "IMPORT",
      status: "PENDING",
      batchSize: options.batchSize ?? 25,
      totalRecords: uniqueUrls.length,
      createdById: options.createdById,
    },
  });

  await prisma.medicineImportRawRecord.createMany({
    data: uniqueUrls.map((sourceUrl) => ({
      jobId: job.id,
      sourceUrl,
      queueKey: makeQueueKey(job.id, options.source, sourceUrl),
      maxAttempts: options.maxAttempts ?? 3,
    })),
  });

  await prisma.$transaction(async (tx) => {
    await createImportLog(tx, job.id, {
      level: "INFO",
      message: `Queued ${uniqueUrls.length} records for ${options.source}.`,
      metadata: { totalRecords: uniqueUrls.length },
    });
  });

  return prisma.medicineImportJob.findUniqueOrThrow({
    where: { id: job.id },
  });
}

export async function exhaustMedicineImportJob(
  jobId: string,
  options: Pick<ProcessMedicineImportOptions, "maxConcurrency" | "delayMs" | "limit"> = {},
) {
  while (true) {
    const pendingNow = await prisma.medicineImportRawRecord.count({
      where: {
        jobId,
        status: {
          in: queueableRawStatuses,
        },
        availableAt: {
          lte: new Date(),
        },
      },
    });

    if (pendingNow > 0) {
      await processMedicineImportJob({
        jobId,
        maxConcurrency: options.maxConcurrency,
        delayMs: options.delayMs,
        limit: options.limit,
      });
      continue;
    }

    const pendingLater = await prisma.medicineImportRawRecord.findFirst({
      where: {
        jobId,
        status: {
          in: queueableRawStatuses,
        },
      },
      orderBy: [{ availableAt: "asc" }],
      select: {
        availableAt: true,
      },
    });

    if (!pendingLater) {
      return syncMedicineImportJob(jobId);
    }

    const waitMs = Math.max(0, pendingLater.availableAt.getTime() - Date.now());
    if (waitMs > 0) {
      await sleep(waitMs);
    }
  }
}

export async function runMedicineImportToCompletion(options: RunMedicineImportToCompletionOptions) {
  const job = await queueMedicineImportJob(options);
  return exhaustMedicineImportJob(job.id, {
    maxConcurrency: options.maxConcurrency,
    delayMs: options.delayMs,
    limit: options.batchSize,
  });
}

export async function processMedicineImportJob({
  jobId,
  maxConcurrency = 2,
  delayMs = 600,
  limit,
}: ProcessMedicineImportOptions) {
  const job = await prisma.medicineImportJob.findUniqueOrThrow({
    where: { id: jobId },
  });

  const adapter = adapterRegistry[job.source as StructuredMedicineRecord["source"]];
  if (!adapter) {
    throw new Error(`No catalog import adapter is registered for source ${job.source}.`);
  }

  await prisma.medicineImportJob.update({
    where: { id: jobId },
    data: {
      status: "RUNNING",
      startedAt: job.startedAt ?? new Date(),
    },
  });

  const rawRecords = await prisma.medicineImportRawRecord.findMany({
    where: {
      jobId,
      status: {
        in: queueableRawStatuses,
      },
      availableAt: {
        lte: new Date(),
      },
    },
    orderBy: [{ createdAt: "asc" }],
    take: limit ?? job.batchSize,
  });

  if (!rawRecords.length) {
    return syncMedicineImportJob(jobId);
  }

  const limiter = pLimit(Math.max(1, Math.min(maxConcurrency, 5)));

  await Promise.all(
    rawRecords.map((rawRecord, index) =>
      limiter(async () => {
        if (index > 0) {
          await sleep(delayMs);
        }

        await prisma.medicineImportRawRecord.update({
          where: { id: rawRecord.id },
          data: {
            status: "PROCESSING",
            attemptCount: {
              increment: 1,
            },
          },
        });

        try {
          const structuredRecord = await adapter.fetchAndParse(rawRecord.sourceUrl);
          const stagingDraft = buildStagingDraft(structuredRecord);
          const duplicateMedicine = await findCatalogDuplicate(prisma, stagingDraft.duplicateKey);
          const changeSummary = duplicateMedicine
            ? summarizeCatalogChanges(duplicateMedicine, {
                canonicalName: buildMedicineCanonicalName({
                  brandName: stagingDraft.brandName,
                  genericName: stagingDraft.genericName,
                  strength: stagingDraft.strength,
                  dosageForm: stagingDraft.dosageForm,
                  manufacturerName: stagingDraft.manufacturerName,
                }),
                strength: stagingDraft.strength,
                dosageForm: stagingDraft.dosageForm,
                packSize: stagingDraft.packSize,
                description: stagingDraft.description,
                indications: stagingDraft.indications,
                pharmacology: stagingDraft.pharmacology,
                dosageAdministration: stagingDraft.dosageAdministration,
                contraindications: stagingDraft.contraindications,
                interactions: stagingDraft.interactions,
                pregnancyLactation: stagingDraft.pregnancyLactation,
                precautionsWarnings: stagingDraft.precautionsWarnings,
                therapeuticClass: stagingDraft.therapeuticClass,
                storageConditions: stagingDraft.storageConditions,
                prescriptionRequired: stagingDraft.prescriptionRequired,
              })
            : null;

          await prisma.$transaction(async (tx) => {
            const updatedRaw = await tx.medicineImportRawRecord.update({
              where: { id: rawRecord.id },
              data: {
                payload: stagingDraft.rawPayload,
                payloadHash: stagingDraft.sourceChecksum,
                status: "PROCESSED",
                processedAt: new Date(),
                lastError: null,
              },
            });

            const stagingRecord = await tx.medicineImportStagingRecord.upsert({
              where: { rawRecordId: rawRecord.id },
              create: {
                jobId,
                rawRecordId: rawRecord.id,
                source: stagingDraft.source,
                sourceUrl: stagingDraft.sourceUrl,
                sourceExternalId: stagingDraft.sourceExternalId,
                status: duplicateMedicine ? "DUPLICATE" : "PENDING_REVIEW",
                duplicateKey: stagingDraft.duplicateKey,
                normalizedBrandName: stagingDraft.normalizedBrandName,
                normalizedGenericName: stagingDraft.normalizedGenericName,
                normalizedStrength: stagingDraft.normalizedStrength,
                normalizedDosageForm: stagingDraft.normalizedDosageForm,
                normalizedManufacturerName: stagingDraft.normalizedManufacturerName,
                brandName: stagingDraft.brandName,
                genericName: stagingDraft.genericName,
                manufacturerName: stagingDraft.manufacturerName,
                strength: stagingDraft.strength,
                dosageForm: stagingDraft.dosageForm,
                packSize: stagingDraft.packSize,
                description: stagingDraft.description,
                indications: stagingDraft.indications,
                pharmacology: stagingDraft.pharmacology,
                dosageAdministration: stagingDraft.dosageAdministration,
                contraindications: stagingDraft.contraindications,
                interactions: stagingDraft.interactions,
                pregnancyLactation: stagingDraft.pregnancyLactation,
                precautionsWarnings: stagingDraft.precautionsWarnings,
                therapeuticClass: stagingDraft.therapeuticClass,
                storageConditions: stagingDraft.storageConditions,
                prescriptionRequired: stagingDraft.prescriptionRequired,
                searchDocument: stagingDraft.searchDocument,
                sourceChecksum: stagingDraft.sourceChecksum,
                rawPayload: stagingDraft.rawPayload,
                changeSummary: changeSummary ? (changeSummary as Prisma.InputJsonValue) : Prisma.JsonNull,
                duplicateMedicineId: duplicateMedicine?.id,
              },
              update: {
                source: stagingDraft.source,
                sourceUrl: stagingDraft.sourceUrl,
                sourceExternalId: stagingDraft.sourceExternalId,
                status: duplicateMedicine ? "DUPLICATE" : "PENDING_REVIEW",
                duplicateKey: stagingDraft.duplicateKey,
                normalizedBrandName: stagingDraft.normalizedBrandName,
                normalizedGenericName: stagingDraft.normalizedGenericName,
                normalizedStrength: stagingDraft.normalizedStrength,
                normalizedDosageForm: stagingDraft.normalizedDosageForm,
                normalizedManufacturerName: stagingDraft.normalizedManufacturerName,
                brandName: stagingDraft.brandName,
                genericName: stagingDraft.genericName,
                manufacturerName: stagingDraft.manufacturerName,
                strength: stagingDraft.strength,
                dosageForm: stagingDraft.dosageForm,
                packSize: stagingDraft.packSize,
                description: stagingDraft.description,
                indications: stagingDraft.indications,
                pharmacology: stagingDraft.pharmacology,
                dosageAdministration: stagingDraft.dosageAdministration,
                contraindications: stagingDraft.contraindications,
                interactions: stagingDraft.interactions,
                pregnancyLactation: stagingDraft.pregnancyLactation,
                precautionsWarnings: stagingDraft.precautionsWarnings,
                therapeuticClass: stagingDraft.therapeuticClass,
                storageConditions: stagingDraft.storageConditions,
                prescriptionRequired: stagingDraft.prescriptionRequired,
                searchDocument: stagingDraft.searchDocument,
                sourceChecksum: stagingDraft.sourceChecksum,
                rawPayload: stagingDraft.rawPayload,
                changeSummary: changeSummary ? (changeSummary as Prisma.InputJsonValue) : Prisma.JsonNull,
                duplicateMedicineId: duplicateMedicine?.id,
                reviewNotes: duplicateMedicine ? "Potential duplicate found in published catalog." : null,
                mergeTargetMedicineId: null,
                publishedMedicineId: null,
                publishedAt: null,
                reviewedById: null,
                reviewedAt: null,
              },
            });

            await tx.medicineFieldSource.deleteMany({
              where: {
                stagingRecordId: stagingRecord.id,
                medicineId: null,
              },
            });

            await persistFieldSources(tx, {
              jobId,
              rawRecordId: updatedRaw.id,
              stagingRecordId: stagingRecord.id,
              source: stagingDraft.source,
              sourceUrl: stagingDraft.sourceUrl,
              sourceExternalId: stagingDraft.sourceExternalId,
              data: fieldValueMap(stagingDraft),
            });

            await createImportLog(tx, jobId, {
              rawRecordId: updatedRaw.id,
              stagingRecordId: stagingRecord.id,
              level: "INFO",
              message: duplicateMedicine
                ? `Staged duplicate candidate for ${stagingDraft.brandName}.`
                : `Staged ${stagingDraft.brandName} for manual review.`,
              metadata: {
                duplicateMedicineId: duplicateMedicine?.id ?? null,
                duplicateKey: stagingDraft.duplicateKey,
              },
            });
          });
        } catch (error) {
          const attemptNumber = rawRecord.attemptCount + 1;
          const message = error instanceof Error ? error.message : "Unknown import error";
          const finalFailure = attemptNumber >= rawRecord.maxAttempts;

          await prisma.$transaction(async (tx) => {
            await tx.medicineImportRawRecord.update({
              where: { id: rawRecord.id },
              data: {
                status: finalFailure ? "FAILED" : "RETRY_PENDING",
                lastError: message,
                availableAt: finalFailure ? new Date() : new Date(Date.now() + computeRetryDelayMs(attemptNumber)),
                processedAt: finalFailure ? new Date() : null,
              },
            });

            await createImportLog(tx, jobId, {
              rawRecordId: rawRecord.id,
              level: finalFailure ? "ERROR" : "WARN",
              message: finalFailure
                ? `Import failed permanently for ${rawRecord.sourceUrl}.`
                : `Import attempt ${attemptNumber} failed for ${rawRecord.sourceUrl}; record will retry.`,
              metadata: {
                error: message,
                attemptNumber,
                maxAttempts: rawRecord.maxAttempts,
              },
            });
          });
        }

        await prisma.medicineImportJob.update({
          where: { id: jobId },
          data: {
            resumeToken: rawRecord.queueKey,
          },
        });
      }),
    ),
  );

  return syncMedicineImportJob(jobId);
}

export async function reviewMedicineStagingRecords({
  recordIds,
  action,
  actorId,
  notes,
  duplicateMedicineId,
  mergeTargetMedicineId,
}: ReviewMedicineStagingOptions) {
  if (!recordIds.length) {
    throw new Error("Select at least one staging record.");
  }

  if (action === "MARK_DUPLICATE" && !duplicateMedicineId) {
    throw new Error("A duplicate medicine target is required.");
  }

  if (action === "MERGE" && !mergeTargetMedicineId) {
    throw new Error("A merge target medicine is required.");
  }

  return prisma.$transaction(async (tx) => {
    const records = await tx.medicineImportStagingRecord.findMany({
      where: {
        id: {
          in: recordIds,
        },
      },
      select: {
        id: true,
        jobId: true,
      },
    });

    if (!records.length) {
      throw new Error("No staging records were found.");
    }

    const nextStatus =
      action === "APPROVE" ? "APPROVED" : action === "REJECT" ? "REJECTED" : action === "MARK_DUPLICATE" ? "DUPLICATE" : "APPROVED";

    await tx.medicineImportStagingRecord.updateMany({
      where: {
        id: {
          in: records.map((record) => record.id),
        },
      },
      data: {
        status: nextStatus,
        reviewNotes: notes?.trim() || null,
        reviewedById: actorId,
        reviewedAt: new Date(),
        duplicateMedicineId: action === "MARK_DUPLICATE" ? duplicateMedicineId : undefined,
        mergeTargetMedicineId: action === "MERGE" ? mergeTargetMedicineId : action === "APPROVE" ? null : undefined,
      },
    });

    for (const record of records) {
      await createImportLog(tx, record.jobId, {
        stagingRecordId: record.id,
        level: "INFO",
        message: `Review action ${action} applied.`,
        metadata: {
          actorId,
          duplicateMedicineId: duplicateMedicineId ?? null,
          mergeTargetMedicineId: mergeTargetMedicineId ?? null,
        },
      });
    }

    const uniqueJobs = [...new Set(records.map((record) => record.jobId))];
    await Promise.all(uniqueJobs.map((jobId) => syncMedicineImportJob(jobId, tx)));

    return tx.medicineImportStagingRecord.findMany({
      where: {
        id: {
          in: recordIds,
        },
      },
    });
  });
}

export async function publishMedicineStagingRecords({ actorId, jobId, recordIds }: PublishMedicineStagingOptions) {
  const where: Prisma.MedicineImportStagingRecordWhereInput = {
    status: "APPROVED",
    publishedAt: null,
    ...(jobId ? { jobId } : {}),
    ...(recordIds?.length
      ? {
          id: {
            in: recordIds,
          },
        }
      : {}),
  };

  const stagingRows = await prisma.medicineImportStagingRecord.findMany({
    where,
    take: maxPublishBatchSize,
    orderBy: [{ reviewedAt: "asc" }, { createdAt: "asc" }],
    include: {
      job: true,
      rawRecord: true,
    },
  });

  if (!stagingRows.length) {
    return { published: 0 };
  }

  let published = 0;

  for (const stagingRow of stagingRows) {
    await prisma.$transaction(async (tx) => {
      const manufacturer = await ensureManufacturer(tx, stagingRow.manufacturerName);
      const generic = await ensureGeneric(tx, stagingRow.genericName);
      const brand = await ensureBrand(tx, stagingRow.brandName, manufacturer.id, generic.id, stagingRow.manufacturerName);
      const canonicalName = buildMedicineCanonicalName({
        brandName: stagingRow.brandName,
        genericName: stagingRow.genericName,
        strength: stagingRow.strength,
        dosageForm: stagingRow.dosageForm,
        manufacturerName: stagingRow.manufacturerName,
      });
      const targetId = stagingRow.mergeTargetMedicineId ?? stagingRow.duplicateMedicineId ?? stagingRow.publishedMedicineId ?? undefined;
      const existingMedicine = targetId
        ? await tx.medicineCatalog.findUnique({
            where: { id: targetId },
            include: {
              price: true,
              inventory: true,
              images: {
                orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
              },
            },
          })
        : await tx.medicineCatalog.findUnique({
            where: { duplicateKey: stagingRow.duplicateKey },
            include: {
              price: true,
              inventory: true,
              images: {
                orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
              },
            },
          });

      const beforeData = existingMedicine ? serializeMedicineSnapshot(existingMedicine) : null;
      const publishData: Prisma.MedicineCatalogUncheckedCreateInput = {
        manufacturerId: manufacturer.id,
        genericId: generic.id,
        brandId: brand?.id ?? null,
        canonicalName,
        slug:
          existingMedicine?.slug ??
          (await buildUniqueMedicineSlug(tx, canonicalName, stagingRow.manufacturerName, stagingRow.duplicateKey)),
        duplicateKey: stagingRow.duplicateKey,
        normalizedBrandName: stagingRow.normalizedBrandName,
        normalizedGenericName: stagingRow.normalizedGenericName,
        normalizedStrength: stagingRow.normalizedStrength,
        normalizedDosageForm: stagingRow.normalizedDosageForm,
        normalizedManufacturerName: stagingRow.normalizedManufacturerName,
        strength: stagingRow.strength,
        dosageForm: stagingRow.dosageForm,
        packSize: stagingRow.packSize,
        description: stagingRow.description,
        indications: stagingRow.indications,
        pharmacology: stagingRow.pharmacology,
        dosageAdministration: stagingRow.dosageAdministration,
        contraindications: stagingRow.contraindications,
        interactions: stagingRow.interactions,
        pregnancyLactation: stagingRow.pregnancyLactation,
        precautionsWarnings: stagingRow.precautionsWarnings,
        therapeuticClass: stagingRow.therapeuticClass,
        storageConditions: stagingRow.storageConditions,
        prescriptionRequired: stagingRow.prescriptionRequired,
        type: stagingRow.prescriptionRequired ? ProductType.PRESCRIPTION : ProductType.OTC,
        searchDocument: buildMedicineSearchDocument([stagingRow.searchDocument]),
        sourceChecksum: stagingRow.sourceChecksum,
        lastImportJobId: stagingRow.jobId,
        lastSourceSyncedAt: new Date(),
        publishedAt: new Date(),
      };

      const medicine = existingMedicine
        ? await tx.medicineCatalog.update({
            where: { id: existingMedicine.id },
            data: publishData,
            include: {
              price: true,
              inventory: true,
              images: true,
            },
          })
        : await tx.medicineCatalog.create({
            data: publishData,
            include: {
              price: true,
              inventory: true,
              images: true,
            },
          });

      await tx.medicineInventory.upsert({
        where: {
          medicineId: medicine.id,
        },
        update: {
          stockStatus: existingMedicine?.inventory?.stockStatus ?? "OUT_OF_STOCK",
          reorderThreshold: existingMedicine?.inventory?.reorderThreshold ?? 10,
        },
        create: {
          medicineId: medicine.id,
          stockStatus: "OUT_OF_STOCK",
          reorderThreshold: 10,
        },
      });

      await upsertMedicineImages(tx, medicine.id, stagingRow.rawPayload, stagingRow.sourceUrl, canonicalName, Boolean(existingMedicine));
      await persistFieldSources(tx, {
        jobId: stagingRow.jobId,
        rawRecordId: stagingRow.rawRecordId,
        stagingRecordId: stagingRow.id,
        medicineId: medicine.id,
        source: stagingRow.source,
        sourceUrl: stagingRow.sourceUrl,
        sourceExternalId: stagingRow.sourceExternalId ?? undefined,
        data: fieldValueMap({
          brandName: stagingRow.brandName,
          genericName: stagingRow.genericName,
          manufacturerName: stagingRow.manufacturerName,
          strength: stagingRow.strength ?? undefined,
          dosageForm: stagingRow.dosageForm ?? undefined,
          packSize: stagingRow.packSize ?? undefined,
          description: stagingRow.description ?? undefined,
          indications: stagingRow.indications ?? undefined,
          pharmacology: stagingRow.pharmacology ?? undefined,
          dosageAdministration: stagingRow.dosageAdministration ?? undefined,
          contraindications: stagingRow.contraindications ?? undefined,
          interactions: stagingRow.interactions ?? undefined,
          pregnancyLactation: stagingRow.pregnancyLactation ?? undefined,
          precautionsWarnings: stagingRow.precautionsWarnings ?? undefined,
          therapeuticClass: stagingRow.therapeuticClass ?? undefined,
          storageConditions: stagingRow.storageConditions ?? undefined,
          prescriptionRequired: stagingRow.prescriptionRequired,
          imageUrls: extractImageUrlsFromPayload(stagingRow.rawPayload),
        }),
      });

      const afterData = serializeMedicineSnapshot(
        await tx.medicineCatalog.findUniqueOrThrow({
          where: { id: medicine.id },
          include: {
            price: true,
            inventory: true,
            images: true,
          },
        }),
      );

      await tx.medicineImportStagingRecord.update({
        where: { id: stagingRow.id },
        data: {
          status: "PUBLISHED",
          publishedMedicineId: medicine.id,
          publishedAt: new Date(),
        },
      });

      await tx.medicinePublishLog.create({
        data: {
          jobId: stagingRow.jobId,
          stagingRecordId: stagingRow.id,
          medicineId: medicine.id,
          action: existingMedicine ? "UPDATED" : "CREATED",
          beforeData: beforeData ? (beforeData as Prisma.InputJsonValue) : Prisma.JsonNull,
          afterData: afterData as Prisma.InputJsonValue,
          actorId,
        },
      });

      await createImportLog(tx, stagingRow.jobId, {
        rawRecordId: stagingRow.rawRecordId,
        stagingRecordId: stagingRow.id,
        level: "INFO",
        message: existingMedicine ? `Published update for ${canonicalName}.` : `Published ${canonicalName}.`,
        metadata: { actorId, medicineId: medicine.id },
      });
    });

    published += 1;
  }

  const touchedJobs = [...new Set(stagingRows.map((row) => row.jobId))];
  await Promise.all(touchedJobs.map((id) => syncMedicineImportJob(id)));

  return { published };
}

export async function rollbackMedicineImportJob({ jobId, actorId }: RollbackMedicineJobOptions) {
  const logs = await prisma.medicinePublishLog.findMany({
    where: {
      jobId,
      rolledBackAt: null,
    },
    orderBy: [{ createdAt: "desc" }],
  });

  if (!logs.length) {
    return { rolledBack: 0 };
  }

  for (const log of logs) {
    await prisma.$transaction(async (tx) => {
      const beforeData = isSnapshot(log.beforeData) ? log.beforeData : null;

      if (determineRollbackMode(beforeData) === "UNPUBLISH") {
        await tx.medicineCatalog.update({
          where: { id: log.medicineId },
          data: {
            publishedAt: null,
            lastImportJobId: jobId,
          },
        });
      } else {
        await restoreMedicineSnapshot(tx, beforeData as MedicineSnapshot);
      }

      await tx.medicineImportStagingRecord.update({
        where: { id: log.stagingRecordId },
        data: {
          status: beforeData ? "APPROVED" : "PENDING_REVIEW",
          publishedAt: null,
        },
      });

      await tx.medicinePublishLog.update({
        where: { id: log.id },
        data: {
          rolledBackAt: new Date(),
          rolledBackById: actorId,
        },
      });

      await createImportLog(tx, log.jobId, {
        stagingRecordId: log.stagingRecordId,
        level: "WARN",
        message: `Rolled back publish action ${log.action}.`,
        metadata: { actorId, medicineId: log.medicineId },
      });
    });
  }

  await prisma.medicineImportJob.update({
    where: { id: jobId },
    data: {
      rollbackStatus: "ROLLED_BACK",
    },
  });

  await syncMedicineImportJob(jobId);

  return { rolledBack: logs.length };
}

export async function syncMedicineImportJob(jobId: string, client: PrismaLike = prisma) {
  const [totalRecords, processedSuccess, failed, queuedOrRetrying, staged, approved, published] = await Promise.all([
    client.medicineImportRawRecord.count({ where: { jobId } }),
    client.medicineImportRawRecord.count({
      where: {
        jobId,
        status: "PROCESSED",
      },
    }),
    client.medicineImportRawRecord.count({
      where: {
        jobId,
        status: "FAILED",
      },
    }),
    client.medicineImportRawRecord.count({
      where: {
        jobId,
        status: {
          in: ["QUEUED", "RETRY_PENDING", "PROCESSING"],
        },
      },
    }),
    client.medicineImportStagingRecord.count({ where: { jobId } }),
    client.medicineImportStagingRecord.count({
      where: {
        jobId,
        status: "APPROVED",
      },
    }),
    client.medicineImportStagingRecord.count({
      where: {
        jobId,
        status: "PUBLISHED",
      },
    }),
  ]);

  const processed = processedSuccess + failed;
  const status =
    queuedOrRetrying > 0
      ? "RUNNING"
      : failed > 0
        ? processedSuccess > 0 || published > 0
          ? "PARTIAL"
          : "FAILED"
        : "COMPLETED";

  return client.medicineImportJob.update({
    where: { id: jobId },
    data: {
      status,
      totalRecords,
      processed,
      staged,
      approved,
      published,
      failed,
      errorSummary: failed > 0 ? `${failed} records failed. Review logs before resuming.` : null,
      finishedAt: queuedOrRetrying > 0 ? null : new Date(),
    },
  });
}

async function ensureManufacturer(tx: Prisma.TransactionClient, name: string) {
  const displayName = name.trim() || "Unknown manufacturer";
  const normalizedName = normalizeCatalogText(displayName);

  const existing = await tx.medicineManufacturer.findUnique({
    where: { normalizedName },
  });

  if (existing) {
    return tx.medicineManufacturer.update({
      where: { id: existing.id },
      data: { name: displayName },
    });
  }

  return tx.medicineManufacturer.create({
    data: {
      name: displayName,
      slug: await buildUniqueScopedSlug(
        tx,
        "medicineManufacturer",
        buildMedicineSlug({ manufacturerName: displayName, brandName: displayName }),
        normalizedName,
      ),
      normalizedName,
    },
  });
}

async function ensureGeneric(tx: Prisma.TransactionClient, name: string) {
  const displayName = name.trim() || "Unknown generic";
  const normalizedName = normalizeCatalogText(displayName);

  const existing = await tx.medicineGeneric.findUnique({
    where: { normalizedName },
  });

  if (existing) {
    return tx.medicineGeneric.update({
      where: { id: existing.id },
      data: { name: displayName },
    });
  }

  return tx.medicineGeneric.create({
    data: {
      name: displayName,
      slug: await buildUniqueScopedSlug(
        tx,
        "medicineGeneric",
        buildMedicineSlug({ genericName: displayName, brandName: displayName }),
        normalizedName,
      ),
      normalizedName,
    },
  });
}

async function ensureBrand(
  tx: Prisma.TransactionClient,
  name: string,
  manufacturerId: string,
  genericId: string,
  manufacturerName: string,
) {
  const displayName = name.trim();
  if (!displayName) return null;

  const normalizedName = normalizeCatalogText(displayName);
  const existing = await tx.medicineBrand.findFirst({
    where: {
      normalizedName,
      manufacturerId,
    },
  });

  if (existing) {
    return tx.medicineBrand.update({
      where: { id: existing.id },
      data: { name: displayName, genericId },
    });
  }

  return tx.medicineBrand.create({
    data: {
      name: displayName,
      slug: await buildUniqueScopedSlug(
        tx,
        "medicineBrand",
        buildMedicineSlug({ brandName: displayName, manufacturerName }),
        `${normalizedName}:${manufacturerId}:${genericId}`,
      ),
      normalizedName,
      manufacturerId,
      genericId,
    },
  });
}

function inferPrescriptionRequired(record: StructuredMedicineRecord) {
  if (typeof (record.raw as Record<string, unknown>).prescriptionRequired === "boolean") {
    return Boolean((record.raw as Record<string, unknown>).prescriptionRequired);
  }

  const haystack = JSON.stringify({
    source: record.source,
    raw: record.raw,
    description: record.description,
    indications: record.indications,
    pharmacology: record.pharmacology,
  }).toLowerCase();

  return /\brx\b|prescription only|prescription required|schedule/.test(haystack);
}

function extractImageUrls(record: StructuredMedicineRecord) {
  const urls = new Set<string>();
  for (const value of [...(record.imageUrls ?? []), record.imageUrl].filter(Boolean)) {
    const url = String(value);
    if (isStorefrontSafeMedicineImageUrl(url)) {
      urls.add(url);
    }
  }
  return [...urls];
}

function extractImageUrlsFromPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return [];
  const raw = payload as { imageUrls?: unknown; imageUrl?: unknown };
  const urls = new Set<string>();

  if (Array.isArray(raw.imageUrls)) {
    for (const value of raw.imageUrls) {
      if (typeof value === "string" && value.trim() && isStorefrontSafeMedicineImageUrl(value.trim())) {
        urls.add(value.trim());
      }
    }
  }

  if (typeof raw.imageUrl === "string" && raw.imageUrl.trim() && isStorefrontSafeMedicineImageUrl(raw.imageUrl.trim())) {
    urls.add(raw.imageUrl.trim());
  }

  return [...urls];
}

function fieldValueMap(data: Partial<Record<TrackedMedicineField, unknown>>) {
  return trackedMedicineFields.reduce<Record<TrackedMedicineField, unknown>>((acc, fieldName) => {
    acc[fieldName] = data[fieldName];
    return acc;
  }, {} as Record<TrackedMedicineField, unknown>);
}

async function persistFieldSources(
  tx: Prisma.TransactionClient,
  params: {
    jobId: string;
    rawRecordId?: string;
    stagingRecordId?: string;
    medicineId?: string;
    source: string;
    sourceUrl: string;
    sourceExternalId?: string;
    data: Record<TrackedMedicineField, unknown>;
  },
) {
  const existing = params.medicineId
    ? await tx.medicineFieldSource.findMany({
        where: {
          medicineId: params.medicineId,
          source: params.source,
          fieldName: {
            in: [...trackedMedicineFields],
          },
        },
        orderBy: [{ createdAt: "desc" }],
      })
    : [];

  const latestByField = new Map<string, MedicineFieldSource>();
  for (const item of existing) {
    if (!latestByField.has(item.fieldName)) {
      latestByField.set(item.fieldName, item);
    }
  }

  const rows: Prisma.MedicineFieldSourceCreateManyInput[] = [];

  for (const fieldName of trackedMedicineFields) {
    const value = params.data[fieldName];
    if (typeof value === "undefined" || value === null || value === "") continue;

    const serializedValue = Array.isArray(value) ? value.join(" | ") : String(value);
    const normalizedValue = normalizeCatalogText(serializedValue);
    const valueHash = hashValue(serializedValue);
    const previous = latestByField.get(fieldName);

    rows.push({
      jobId: params.jobId,
      rawRecordId: params.rawRecordId,
      stagingRecordId: params.stagingRecordId,
      medicineId: params.medicineId,
      fieldName,
      source: params.source,
      sourceUrl: params.sourceUrl,
      sourceExternalId: params.sourceExternalId,
      sourceValue: serializedValue,
      normalizedValue,
      valueHash,
      changed: previous ? previous.valueHash !== valueHash : false,
    });
  }

  if (rows.length) {
    await tx.medicineFieldSource.createMany({
      data: rows,
    });
  }
}

async function upsertMedicineImages(
  tx: Prisma.TransactionClient,
  medicineId: string,
  rawPayload: unknown,
  sourceUrl: string,
  canonicalName: string,
  preserveExisting: boolean,
) {
  const incomingUrls = extractImageUrlsFromPayload(rawPayload);
  const existingImages = await tx.medicineImage.findMany({
    where: { medicineId },
  });

  if (incomingUrls.length) {
    const existingUrlSet = new Set(existingImages.map((image) => image.imageUrl));
    let isFirst = existingImages.length === 0;
    for (const imageUrl of incomingUrls) {
      if (existingUrlSet.has(imageUrl)) continue;
      await tx.medicineImage.create({
        data: {
          medicineId,
          imageUrl,
          sourceUrl,
          altText: canonicalName,
          isPrimary: isFirst,
          approvedAt: new Date(),
        },
      });
      isFirst = false;
    }
    return;
  }

  if (!existingImages.length || !preserveExisting) {
    if (!existingImages.find((image) => image.isFallback)) {
      await tx.medicineImage.create({
        data: {
          medicineId,
          imageUrl: "/images/medicine-placeholder.svg",
          sourceUrl,
          altText: `${canonicalName} placeholder image`,
          isPrimary: existingImages.length === 0,
          isFallback: true,
          approvedAt: new Date(),
        },
      });
    }
  }
}

async function createImportLog(
  tx: Prisma.TransactionClient,
  jobId: string,
  input: {
    rawRecordId?: string;
    stagingRecordId?: string;
    level: string;
    message: string;
    metadata?: Record<string, unknown>;
  },
) {
  await tx.medicineImportLog.create({
    data: {
      jobId,
      rawRecordId: input.rawRecordId,
      stagingRecordId: input.stagingRecordId,
      level: input.level,
      message: input.message,
      metadata: input.metadata ? (input.metadata as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });
}

function serializeMedicineSnapshot(
  medicine: MedicineCatalog & {
    price: { currency: string; mrp: Prisma.Decimal | null; salePrice: Prisma.Decimal | null; purchasePrice: Prisma.Decimal | null; priceSource: string | null; effectiveAt: Date | null } | null;
    inventory: { sku: string | null; barcode: string | null; onHand: number; reserved: number; reorderThreshold: number; stockStatus: string } | null;
    images: Array<{ imageUrl: string; sourceUrl: string | null; altText: string | null; isPrimary: boolean; isFallback: boolean; approvedAt: Date | null }>;
  },
): MedicineSnapshot {
  return {
    id: medicine.id,
    manufacturerId: medicine.manufacturerId,
    genericId: medicine.genericId,
    brandId: medicine.brandId,
    legacyProductId: medicine.legacyProductId,
    canonicalName: medicine.canonicalName,
    slug: medicine.slug,
    duplicateKey: medicine.duplicateKey,
    normalizedBrandName: medicine.normalizedBrandName,
    normalizedGenericName: medicine.normalizedGenericName,
    normalizedStrength: medicine.normalizedStrength,
    normalizedDosageForm: medicine.normalizedDosageForm,
    normalizedManufacturerName: medicine.normalizedManufacturerName,
    strength: medicine.strength,
    dosageForm: medicine.dosageForm,
    packSize: medicine.packSize,
    description: medicine.description,
    indications: medicine.indications,
    pharmacology: medicine.pharmacology,
    dosageAdministration: medicine.dosageAdministration,
    contraindications: medicine.contraindications,
    interactions: medicine.interactions,
    pregnancyLactation: medicine.pregnancyLactation,
    precautionsWarnings: medicine.precautionsWarnings,
    therapeuticClass: medicine.therapeuticClass,
    storageConditions: medicine.storageConditions,
    prescriptionRequired: medicine.prescriptionRequired,
    type: medicine.type,
    searchDocument: medicine.searchDocument,
    sourceChecksum: medicine.sourceChecksum,
    lastImportJobId: medicine.lastImportJobId,
    lastSourceSyncedAt: medicine.lastSourceSyncedAt?.toISOString() ?? null,
    publishedAt: medicine.publishedAt?.toISOString() ?? null,
    price: medicine.price
      ? {
          currency: medicine.price.currency,
          mrp: medicine.price.mrp?.toString() ?? null,
          salePrice: medicine.price.salePrice?.toString() ?? null,
          purchasePrice: medicine.price.purchasePrice?.toString() ?? null,
          priceSource: medicine.price.priceSource,
          effectiveAt: medicine.price.effectiveAt?.toISOString() ?? null,
        }
      : null,
    inventory: medicine.inventory
      ? {
          sku: medicine.inventory.sku,
          barcode: medicine.inventory.barcode,
          onHand: medicine.inventory.onHand,
          reserved: medicine.inventory.reserved,
          reorderThreshold: medicine.inventory.reorderThreshold,
          stockStatus: medicine.inventory.stockStatus,
        }
      : null,
    images: medicine.images.map((image) => ({
      imageUrl: image.imageUrl,
      sourceUrl: image.sourceUrl,
      altText: image.altText,
      isPrimary: image.isPrimary,
      isFallback: image.isFallback,
      approvedAt: image.approvedAt?.toISOString() ?? null,
    })),
  };
}

function isSnapshot(value: Prisma.JsonValue | null): value is MedicineSnapshot {
  return Boolean(value && typeof value === "object" && "id" in value);
}

async function restoreMedicineSnapshot(tx: Prisma.TransactionClient, snapshot: MedicineSnapshot) {
  await tx.medicineCatalog.update({
    where: { id: snapshot.id },
    data: {
      manufacturerId: snapshot.manufacturerId,
      genericId: snapshot.genericId,
      brandId: snapshot.brandId,
      legacyProductId: snapshot.legacyProductId,
      canonicalName: snapshot.canonicalName,
      slug: snapshot.slug,
      duplicateKey: snapshot.duplicateKey,
      normalizedBrandName: snapshot.normalizedBrandName,
      normalizedGenericName: snapshot.normalizedGenericName,
      normalizedStrength: snapshot.normalizedStrength,
      normalizedDosageForm: snapshot.normalizedDosageForm,
      normalizedManufacturerName: snapshot.normalizedManufacturerName,
      strength: snapshot.strength,
      dosageForm: snapshot.dosageForm,
      packSize: snapshot.packSize,
      description: snapshot.description,
      indications: snapshot.indications,
      pharmacology: snapshot.pharmacology,
      dosageAdministration: snapshot.dosageAdministration,
      contraindications: snapshot.contraindications,
      interactions: snapshot.interactions,
      pregnancyLactation: snapshot.pregnancyLactation,
      precautionsWarnings: snapshot.precautionsWarnings,
      therapeuticClass: snapshot.therapeuticClass,
      storageConditions: snapshot.storageConditions,
      prescriptionRequired: snapshot.prescriptionRequired,
      type: snapshot.type,
      searchDocument: snapshot.searchDocument,
      sourceChecksum: snapshot.sourceChecksum,
      lastImportJobId: snapshot.lastImportJobId,
      lastSourceSyncedAt: snapshot.lastSourceSyncedAt ? new Date(snapshot.lastSourceSyncedAt) : null,
      publishedAt: snapshot.publishedAt ? new Date(snapshot.publishedAt) : null,
    },
  });

  if (snapshot.price) {
    await tx.medicinePrice.upsert({
      where: { medicineId: snapshot.id },
      update: {
        currency: snapshot.price.currency,
        mrp: snapshot.price.mrp,
        salePrice: snapshot.price.salePrice,
        purchasePrice: snapshot.price.purchasePrice,
        priceSource: snapshot.price.priceSource,
        effectiveAt: snapshot.price.effectiveAt ? new Date(snapshot.price.effectiveAt) : null,
      },
      create: {
        medicineId: snapshot.id,
        currency: snapshot.price.currency,
        mrp: snapshot.price.mrp,
        salePrice: snapshot.price.salePrice,
        purchasePrice: snapshot.price.purchasePrice,
        priceSource: snapshot.price.priceSource,
        effectiveAt: snapshot.price.effectiveAt ? new Date(snapshot.price.effectiveAt) : null,
      },
    });
  }

  if (snapshot.inventory) {
    await tx.medicineInventory.upsert({
      where: { medicineId: snapshot.id },
      update: snapshot.inventory,
      create: {
        medicineId: snapshot.id,
        ...snapshot.inventory,
      },
    });
  }

  await tx.medicineImage.deleteMany({
    where: { medicineId: snapshot.id },
  });

  if (snapshot.images.length) {
    await tx.medicineImage.createMany({
      data: snapshot.images.map((image) => ({
        medicineId: snapshot.id,
        imageUrl: image.imageUrl,
        sourceUrl: image.sourceUrl,
        altText: image.altText,
        isPrimary: image.isPrimary,
        isFallback: image.isFallback,
        approvedAt: image.approvedAt ? new Date(image.approvedAt) : null,
      })),
    });
  }
}

async function buildUniqueMedicineSlug(
  tx: Prisma.TransactionClient,
  canonicalName: string,
  manufacturerName: string,
  duplicateKey: string,
) {
  return buildUniqueScopedSlug(
    tx,
    "medicineCatalog",
    buildMedicineSlug({ brandName: canonicalName, manufacturerName }) || hashValue(`${canonicalName}:${manufacturerName}`).slice(0, 16),
    duplicateKey,
  );
}

async function buildUniqueScopedSlug(
  tx: Prisma.TransactionClient,
  model: "medicineCatalog" | "medicineManufacturer" | "medicineGeneric" | "medicineBrand",
  preferredSlug: string,
  stableKey: string,
) {
  const baseSlug = preferredSlug || hashValue(stableKey).slice(0, 16);
  const stableSuffix = hashValue(stableKey).slice(0, 6);
  let candidate = baseSlug;
  let counter = 0;

  while (true) {
    const existing =
      model === "medicineCatalog"
        ? await tx.medicineCatalog.findUnique({ where: { slug: candidate }, select: { id: true } })
        : model === "medicineManufacturer"
          ? await tx.medicineManufacturer.findUnique({ where: { slug: candidate }, select: { id: true } })
          : model === "medicineGeneric"
            ? await tx.medicineGeneric.findUnique({ where: { slug: candidate }, select: { id: true } })
            : await tx.medicineBrand.findUnique({ where: { slug: candidate }, select: { id: true } });

    if (!existing) {
      return candidate;
    }

    counter += 1;
    candidate = counter === 1 ? `${baseSlug}-${stableSuffix}` : `${baseSlug}-${stableSuffix}-${counter}`;
  }
}
