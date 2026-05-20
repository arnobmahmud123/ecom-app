import { NextResponse } from "next/server";

import { contractorProfileSchema } from "@/features/contractors/schema";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoContractors } from "@/server/demo-data";
import { getContractorDetailForView } from "@/server/contractors";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("contractors.view");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const contractor = await getContractorDetailForView(id);

    if (!contractor) {
      return NextResponse.json({ message: "Contractor not found." }, { status: 404 });
    }

    return NextResponse.json({ data: contractor });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("contractors.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = contractorProfileSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      const contractor = demoContractors.find((item) => item.id === id);

      if (!contractor) {
        return NextResponse.json({ message: "Contractor not found." }, { status: 404 });
      }

      return NextResponse.json({
        message: `Validated profile update for ${contractor.companyName} in demo mode.`,
        data: payload
      });
    }

    const contractor = await prisma.contractor.findUnique({
      where: { id },
      select: { id: true, companyName: true }
    });

    if (!contractor) {
      return NextResponse.json({ message: "Contractor not found." }, { status: 404 });
    }

    const updated = await prisma.contractor.update({
      where: { id },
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

    return NextResponse.json({
      message: `Contractor ${contractor.companyName} updated.`,
      data: updated
    });
  } catch (error) {
    return handleApiError(error);
  }
}
