import { NextResponse } from "next/server";

import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { listAuditLogsForView } from "@/server/audit-logs";

export async function GET() {
  try {
    const guard = await requireApiPermission("audit.view");

    if ("error" in guard) {
      return guard.error;
    }

    return NextResponse.json({ data: await listAuditLogsForView() });
  } catch (error) {
    return handleApiError(error);
  }
}
