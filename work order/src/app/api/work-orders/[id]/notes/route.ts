import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoWorkOrders } from "@/server/demo-data";
import { workOrderNoteSchema } from "@/features/work-orders/schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("notes.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = workOrderNoteSchema.parse(await request.json());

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
        return NextResponse.json({ message: "Contractor cannot add notes to this work order." }, { status: 403 });
      }

      return NextResponse.json({
        message: `Validated note payload for ${workOrder.orderNumber} in demo mode.`,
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
      return NextResponse.json({ message: "Contractor cannot add notes to this work order." }, { status: 403 });
    }

    const note = await prisma.workOrderNote.create({
      data: {
        workOrderId: id,
        authorId: guard.session.user.id,
        visibility: payload.visibility,
        body: payload.body
      }
    });

    return NextResponse.json({ message: "Note created.", data: note }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
