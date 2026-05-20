import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import {
  processMedicineImportJob,
  queueMedicineImportJob,
  rollbackMedicineImportJob,
} from "@/lib/catalog/import-workflow";
import { catalogImportCreateSchema, catalogImportJobActionSchema } from "@/lib/validators/catalog";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const jobs = await prisma.medicineImportJob.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: 50,
    include: {
      _count: {
        select: {
          rawRecords: true,
          stagingRows: true,
          logs: true,
          publishLogs: true,
        },
      },
    },
  });

  return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = catalogImportCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const job = await queueMedicineImportJob({
    source: parsed.data.source,
    urls: parsed.data.urls,
    batchSize: parsed.data.batchSize,
    maxAttempts: parsed.data.maxAttempts,
    createdById: guard.user.id,
  });

  if (!parsed.data.processNow) {
    return NextResponse.json(job, { status: 201 });
  }

  const processedJob = await processMedicineImportJob({
    jobId: job.id,
    maxConcurrency: parsed.data.maxConcurrency,
    delayMs: parsed.data.delayMs,
  });

  return NextResponse.json(processedJob, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = catalogImportJobActionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  if (parsed.data.action === "ROLLBACK") {
    const result = await rollbackMedicineImportJob({
      jobId: parsed.data.jobId,
      actorId: guard.user.id,
    });
    return NextResponse.json(result);
  }

  const result = await processMedicineImportJob({
    jobId: parsed.data.jobId,
    maxConcurrency: parsed.data.maxConcurrency,
    delayMs: parsed.data.delayMs,
    limit: parsed.data.limit,
  });

  return NextResponse.json(result);
}
