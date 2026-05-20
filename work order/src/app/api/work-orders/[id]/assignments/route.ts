import { NextResponse } from "next/server";

import { assignmentSchema } from "@/features/assignments/schema";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoWorkOrders } from "@/server/demo-data";
import { getContractorAssignmentEligibilityForWorkOrder } from "@/server/contractors";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("work-orders.assign");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = assignmentSchema.parse(await request.json());
    const eligibility = await getContractorAssignmentEligibilityForWorkOrder(id, payload.contractorId);

    if (!eligibility) {
      return NextResponse.json({ message: "Contractor or work order not found." }, { status: 404 });
    }

    if (!eligibility.eligibility.eligible) {
      return NextResponse.json(
        {
          message: `Contractor is not eligible: ${eligibility.eligibility.reasons
            .filter((reason) => reason.severity === "error")
            .map((reason) => reason.message)
            .join(" ")}`
        },
        { status: 409 }
      );
    }

    if (isDemoModeEnabled()) {
      const workOrder = demoWorkOrders.find((item) => item.id === id);

      if (!workOrder) {
        return NextResponse.json({ message: "Work order not found." }, { status: 404 });
      }

      return NextResponse.json({
        message: `Assignment payload for ${workOrder.orderNumber} validated in demo mode.`,
        data: payload
      });
    }

    const currentWorkOrder = await prisma.workOrder.findUnique({
      where: { id },
      select: {
        id: true,
        status: true
      }
    });

    if (!currentWorkOrder) {
      return NextResponse.json({ message: "Work order not found." }, { status: 404 });
    }

    const latestSequence = await prisma.workOrderAssignment.aggregate({
      where: { workOrderId: id },
      _max: { sequence: true }
    });

    const assignment = await prisma.$transaction(async (tx) => {
      const createdAssignment = await tx.workOrderAssignment.create({
        data: {
          workOrderId: id,
          contractorId: payload.contractorId,
          assignedById: guard.session.user.id,
          sequence: (latestSequence._max.sequence ?? 0) + 1,
          dueAt: new Date(payload.dueAt),
          message: payload.message,
          status: "OFFERED"
        }
      });

      await tx.workOrder.update({
        where: { id },
        data: {
          currentContractorId: payload.contractorId,
          contractorDueDate: new Date(payload.dueAt),
          status: "ASSIGNED"
        }
      });

      await tx.workOrderStatusHistory.create({
        data: {
          workOrderId: id,
          changedById: guard.session.user.id,
          fromStatus: currentWorkOrder.status,
          toStatus: "ASSIGNED",
          reason: payload.message
        }
      });

      return createdAssignment;
    });

    return NextResponse.json({ message: "Assignment created.", data: assignment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
