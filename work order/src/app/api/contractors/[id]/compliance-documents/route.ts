import { NextResponse } from "next/server";

import { contractorComplianceDocumentSchema } from "@/features/contractors/schema";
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
    const payload = contractorComplianceDocumentSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      const contractor = demoContractors.find((item) => item.id === id);

      if (!contractor) {
        return NextResponse.json({ message: "Contractor not found." }, { status: 404 });
      }

      return NextResponse.json({
        message: `Validated compliance document for ${contractor.companyName} in demo mode.`,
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

    const existingDocument = await prisma.contractorComplianceDocument.findFirst({
      where: {
        contractorId: id,
        type: payload.type
      },
      orderBy: {
        createdAt: "desc"
      },
      select: {
        id: true
      }
    });

    const data = {
      contractorId: id,
      type: payload.type,
      status: payload.status,
      fileName: payload.fileName,
      fileKey: `contractors/${id}/${payload.type.toLowerCase()}-${Date.now()}`,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      verifiedAt: payload.status === "VALID" ? new Date() : null,
      notes: payload.notes || null
    };

    const document = existingDocument
      ? await prisma.contractorComplianceDocument.update({
          where: { id: existingDocument.id },
          data
        })
      : await prisma.contractorComplianceDocument.create({
          data
        });

    return NextResponse.json({ message: "Compliance document saved.", data: document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
