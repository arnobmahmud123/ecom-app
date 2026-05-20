import { NextResponse } from "next/server";

import { contractorProfileSchema } from "@/features/contractors/schema";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { listContractorsForView } from "@/server/contractors";

export async function GET() {
  try {
    const guard = await requireApiPermission("contractors.view");

    if ("error" in guard) {
      return guard.error;
    }

    return NextResponse.json({ data: await listContractorsForView() });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("contractors.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const payload = contractorProfileSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      return NextResponse.json({
        message: "Contractor payload validated in demo mode.",
        data: payload
      });
    }

    const contractor = await prisma.contractor.create({
      data: {
        companyName: payload.companyName,
        contactName: payload.contactName,
        email: payload.email,
        phone: payload.phone || null,
        status: payload.status,
        city: payload.city || null,
        stateCode: payload.stateCode || null,
        postalCode: payload.postalCode || null,
        score: payload.score,
        ratingAverage: payload.ratingAverage,
        ratingCount: payload.ratingCount,
        onTimeRate: payload.onTimeRate,
        qcPassRate: payload.qcPassRate,
        callbackRate: payload.callbackRate,
        averageTurnaroundHours: payload.averageTurnaroundHours ?? null,
        maxActiveAssignments: payload.maxActiveAssignments,
        acceptsRushOrders: payload.acceptsRushOrders,
        acceptsOccupiedProperties: payload.acceptsOccupiedProperties,
        isPreferred: payload.isPreferred
      }
    });

    return NextResponse.json({ message: "Contractor created.", data: contractor }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
