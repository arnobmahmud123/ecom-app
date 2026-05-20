import pLimit from "p-limit";

import { Prisma } from "@prisma/client";
import type { ImportJobStatus, StagingStatus } from "@prisma/client";

import type { StructuredMedicineRecord } from "@/lib/import/adapter";
import { prisma } from "@/lib/prisma";
import { cacheSourcePayload, getCachedSource } from "@/lib/import/cache";
import { detectDuplicateProduct } from "@/lib/import/dedupe";
import { makeSourceKey, medexAdapter } from "@/lib/import/adapters/medex";

type RunMedexImportOptions = {
  urls: string[];
  createdById?: string;
  dryRun?: boolean;
  maxConcurrency?: number;
  delayMs?: number;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isCaptchaPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return false;
  const record = payload as { brandName?: unknown; sourceUrl?: unknown; raw?: { title?: unknown } };

  const brandName = typeof record.brandName === "string" ? record.brandName.toLowerCase() : "";
  const sourceUrl = typeof record.sourceUrl === "string" ? record.sourceUrl.toLowerCase() : "";
  const rawTitle =
    record.raw && typeof record.raw === "object" && typeof record.raw.title === "string"
      ? record.raw.title.toLowerCase()
      : "";

  return (
    brandName.includes("security check") ||
    rawTitle.includes("security check") ||
    sourceUrl.includes("/captcha-challenge")
  );
}

export async function runMedexImportJob({
  urls,
  createdById,
  dryRun = false,
  maxConcurrency = 2,
  delayMs = 1200,
}: RunMedexImportOptions) {
  const uniqueUrls = [...new Set(urls.filter(Boolean))];

  if (!uniqueUrls.length) {
    throw new Error("No source URLs provided for import");
  }

  const job = await prisma.importJob.create({
    data: {
      source: "MEDEX",
      type: dryRun ? "SYNC" : "IMPORT",
      status: "RUNNING",
      startedAt: new Date(),
      totalRecords: uniqueUrls.length,
      createdById,
    },
  });

  const limit = pLimit(Math.max(1, Math.min(maxConcurrency, 5)));

  let imported = 0;
  let skipped = 0;
  let updated = 0;
  let errors = 0;

  await Promise.all(
    uniqueUrls.map((url, index) =>
      limit(async () => {
        try {
          if (index > 0) {
            await sleep(delayMs);
          }

          let recordFromCache = await getCachedSource(url);
          if (recordFromCache && isCaptchaPayload(recordFromCache.payload)) {
            recordFromCache = null;
          }

          if (!recordFromCache) {
            const parsed = await medexAdapter.fetchAndParse(url);
            recordFromCache = await cacheSourcePayload({
              source: "MEDEX",
              url,
              payload: parsed,
              ttlHours: 12,
            });
          }

          const record = recordFromCache.payload as StructuredMedicineRecord;
          const sourceUrl = record.sourceUrl ?? url;

          const duplicateProduct = await detectDuplicateProduct(record);

          const status: StagingStatus = duplicateProduct ? "DUPLICATE" : "PENDING_REVIEW";

          await prisma.importStagingRecord.create({
            data: {
              jobId: job.id,
              source: "MEDEX",
              sourceExternalId: record.sourceExternalId,
              sourceUrl,
              brandName: record.brandName,
              genericName: record.genericName,
              strength: record.strength,
              dosageForm: record.dosageForm,
              companyName: record.companyName,
              indications: record.indications,
              packAndPrice: record.packAndPrice,
              imageUrl: record.imageUrl,
              raw: record.raw as Prisma.InputJsonValue,
              status,
              duplicateOfProductId: duplicateProduct?.id,
              reviewNotes: duplicateProduct ? "Potential duplicate detected by import dedupe." : null,
            },
          });

          if (record.imageUrl) {
            const existingCandidate = await prisma.imageCandidate.findFirst({
              where: {
                productId: duplicateProduct?.id ?? null,
                sourceUrl: record.imageUrl,
              },
              select: {
                id: true,
              },
            });

            if (!existingCandidate) {
              await prisma.imageCandidate.create({
                data: {
                  productId: duplicateProduct?.id ?? null,
                  sourceUrl: record.imageUrl,
                  sourcePageUrl: sourceUrl,
                  attribution: "Imported metadata candidate from MedEx.",
                  licenseType: "UNKNOWN",
                  status: "PENDING",
                  reviewNotes:
                    "Auto-submitted from MedEx import. Approve only after verifying image usage rights.",
                },
              });
            }
          }

          if (duplicateProduct) {
            skipped += 1;
          } else {
            imported += 1;
          }

          if (duplicateProduct) {
            await prisma.product.update({
              where: {
                id: duplicateProduct.id,
              },
              data: {
                sourceUrl,
                lastSyncedAt: new Date(),
              },
            });

            await prisma.productSourceSync.upsert({
              where: {
                productId_source_sourceUrl: {
                  productId: duplicateProduct.id,
                  source: "MEDEX",
                  sourceUrl,
                },
              },
              update: {
                sourceKey: record.sourceExternalId ?? makeSourceKey(sourceUrl),
                lastSyncedAt: new Date(),
              },
              create: {
                productId: duplicateProduct.id,
                source: "MEDEX",
                sourceUrl,
                sourceKey: record.sourceExternalId ?? makeSourceKey(sourceUrl),
                lastSyncedAt: new Date(),
              },
            });
            updated += 1;
          } else if (record.brandName) {
            const updateResult = await prisma.product.updateMany({
              where: {
                name: {
                  equals: record.brandName,
                  mode: "insensitive",
                },
              },
              data: {
                sourceUrl,
                lastSyncedAt: new Date(),
              },
            });

            if (updateResult.count > 0) {
              updated += updateResult.count;
            }
          }
        } catch (error) {
          errors += 1;
          await prisma.importStagingRecord.create({
            data: {
              jobId: job.id,
              source: "MEDEX",
              sourceUrl: url,
              raw: {
                error: error instanceof Error ? error.message : "Unknown import error",
              },
              status: "PENDING_REVIEW",
              reviewNotes: "Import error. Needs manual verification.",
            },
          });
        }

        await prisma.importJob.update({
          where: { id: job.id },
          data: {
            processed: {
              increment: 1,
            },
          },
        });
      }),
    ),
  );

  const status: ImportJobStatus = errors === 0 ? "COMPLETED" : imported > 0 || updated > 0 ? "PARTIAL" : "FAILED";

  return prisma.importJob.update({
    where: { id: job.id },
    data: {
      status,
      finishedAt: new Date(),
      imported,
      skipped,
      updated,
      errors,
      errorSummary: errors > 0 ? `${errors} URLs failed. Review staging queue.` : null,
    },
  });
}
