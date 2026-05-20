import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { processMedicineImportJob, queueMedicineImportJob } from "@/lib/catalog/import-workflow";
import { medexImportInputSchema } from "@/lib/validators/import";

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = medexImportInputSchema.safeParse(await req.json());

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const job = await queueMedicineImportJob({
    source: "MEDEX",
    urls: parsed.data.urls,
    batchSize: Math.min(parsed.data.urls.length, 25),
    maxAttempts: 3,
    createdById: guard.user.id,
  });

  const processedJob = await processMedicineImportJob({
    jobId: job.id,
    maxConcurrency: parsed.data.maxConcurrency,
    delayMs: parsed.data.delayMs,
  });

  return NextResponse.json(processedJob, { status: 201 });
}
