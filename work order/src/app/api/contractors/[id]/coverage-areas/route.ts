import { NextResponse } from "next/server";

import { contractorCoverageAreaSchema } from "@/features/contractors/schema";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoContractors } from "@/server/demo-data";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("contractors.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = contractorCoverageAreaSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      const contractor = demoContractors.find((item) => item.id === id);

      if (!contractor) {
        return NextResponse.json({ message: "Contractor not found." }, { status: 404 });
      }

      return NextResponse.json({
        message: `Validated coverage area for ${contractor.companyName} in demo mode.`,
        data: payload
      });
    }

    const contractor = await prisma.contractor.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!contractor) {
      return NextResponse.json({ message: "Contractor not found." }, { status: 404 });
    }

    const coverage = await prisma.contractorCoverageArea.create({
      data: {
        contractorId: id,
        stateCode: payload.stateCode,
        county: payload.county || null,
        postalCode: payload.postalCode || null
      }
    });

    return NextResponse.json({ message: "Coverage area added.", data: coverage }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
