import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { listNotifications } from "@/server/app-data";
import { handleApiError } from "@/server/api-response";

export async function GET() {
  try {
    const guard = await requireApiPermission("notifications.view");

    if ("error" in guard) {
      return guard.error;
    }

    if (isDemoModeEnabled()) {
      return NextResponse.json({ data: listNotifications() });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: guard.session.user.id },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ data: notifications });
  } catch (error) {
    return handleApiError(error);
  }
}
