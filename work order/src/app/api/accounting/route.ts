import { NextResponse } from "next/server";

import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { getAccountingSnapshot } from "@/server/accounting";

export async function GET() {
  try {
    const guard = await requireApiPermission("accounting.view");

    if ("error" in guard) {
      return guard.error;
    }

    return NextResponse.json({ data: await getAccountingSnapshot() });
  } catch (error) {
    return handleApiError(error);
  }
}
