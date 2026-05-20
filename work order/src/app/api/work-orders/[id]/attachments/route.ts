import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoWorkOrders } from "@/server/demo-data";
import { workOrderAttachmentSchema } from "@/features/work-orders/schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("attachments.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = workOrderAttachmentSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      const workOrder = demoWorkOrders.find((item) => item.id === id);

      if (!workOrder) {
        return NextResponse.json({ message: "Work order not found." }, { status: 404 });
      }

      if (
        guard.session.user.roles.includes("CONTRACTOR") &&
        guard.session.user.contractorId &&
        workOrder.currentContractorId !== guard.session.user.contractorId
      ) {
        return NextResponse.json({ message: "Contractor cannot attach files to this work order." }, { status: 403 });
      }

      return NextResponse.json({
        message: `Validated attachment payload for ${workOrder.orderNumber} in demo mode.`,
        data: payload
      });
    }

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      select: {
        id: true,
        currentContractorId: true
      }
    });

    if (!workOrder) {
      return NextResponse.json({ message: "Work order not found." }, { status: 404 });
    }

    if (
      guard.session.user.roles.includes("CONTRACTOR") &&
      guard.session.user.contractorId &&
      workOrder.currentContractorId !== guard.session.user.contractorId
    ) {
      return NextResponse.json({ message: "Contractor cannot attach files to this work order." }, { status: 403 });
    }

    const attachment = await prisma.attachment.create({
      data: {
        workOrderId: id,
        uploadedById: guard.session.user.id,
        category: payload.category,
        fileName: payload.fileName,
        fileKey: `manual/${id}/${Date.now()}-${payload.fileName}`,
        fileType: payload.fileType || null,
        fileSize: payload.fileSize ?? null
      }
    });

    return NextResponse.json({ message: "Attachment created.", data: attachment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
