import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/guards";
import { publishMedicineStagingRecords, reviewMedicineStagingRecords } from "@/lib/catalog/import-workflow";
import { catalogReviewActionSchema } from "@/lib/validators/catalog";

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = catalogReviewActionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  if (parsed.data.action === "PUBLISH") {
    const result = await publishMedicineStagingRecords({
      actorId: guard.user.id,
      recordIds: parsed.data.recordIds,
    });

    return NextResponse.json(result);
  }

  const result = await reviewMedicineStagingRecords({
    actorId: guard.user.id,
    action: parsed.data.action,
    recordIds: parsed.data.recordIds,
    notes: parsed.data.notes,
    duplicateMedicineId: parsed.data.duplicateMedicineId,
    mergeTargetMedicineId: parsed.data.mergeTargetMedicineId,
  });

  return NextResponse.json(result);
}
