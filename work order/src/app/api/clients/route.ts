import { NextResponse } from "next/server";

import { clientSchema } from "@/features/clients/schema";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { listClients } from "@/server/app-data";

export async function GET() {
  try {
    const guard = await requireApiPermission("clients.view");

    if ("error" in guard) {
      return guard.error;
    }

    return NextResponse.json({ data: listClients() });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("clients.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const payload = clientSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      return NextResponse.json({
        message: "Client payload validated in demo mode. Persisted creation is enabled when DEMO_MODE=false.",
        data: payload
      });
    }

    const client = await prisma.client.create({
      data: {
        code: payload.code,
        name: payload.name,
        slug: payload.slug,
        primaryContactEmail: payload.primaryContactEmail,
        billingEmail: payload.billingEmail,
        requiresQc: payload.requiresQc,
        defaultDueDays: payload.defaultDueDays
      }
    });

    return NextResponse.json({ message: "Client created.", data: client }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
