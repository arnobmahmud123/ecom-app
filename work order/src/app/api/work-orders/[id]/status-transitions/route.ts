import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiAccess } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoWorkOrders } from "@/server/demo-data";
import { canTransitionWorkOrder, getTransitionDefinition } from "@/features/work-orders/domain";
import { workOrderTransitionSchema } from "@/features/work-orders/schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiAccess({
      anyPermissions: ["work-orders.update", "work-orders.assign", "portal.work-orders.transition"]
    });

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = workOrderTransitionSchema.parse(await request.json());
    const transition = getTransitionDefinition(payload.fromStatus, payload.toStatus);

    if (!transition) {
      return NextResponse.json({ message: "Invalid status transition." }, { status: 400 });
    }

    if (transition.reasonRequired && !payload.reason?.trim()) {
      return NextResponse.json({ message: "A reason is required for this status transition." }, { status: 400 });
    }

    if (!canTransitionWorkOrder(payload.fromStatus, payload.toStatus, guard.session.user)) {
      return NextResponse.json({ message: "You are not allowed to perform this transition." }, { status: 403 });
    }

    if (isDemoModeEnabled()) {
      const workOrder = demoWorkOrders.find((item) => item.id === id);

      if (!workOrder) {
        return NextResponse.json({ message: "Work order not found." }, { status: 404 });
      }

      if (workOrder.status !== payload.fromStatus) {
        return NextResponse.json({ message: "Current status does not match request." }, { status: 409 });
      }

      if (
        guard.session.user.roles.includes("CONTRACTOR") &&
        guard.session.user.contractorId &&
        workOrder.currentContractorId !== guard.session.user.contractorId
      ) {
        return NextResponse.json({ message: "Contractor cannot update this work order." }, { status: 403 });
      }

      return NextResponse.json({
        message: `Validated ${payload.fromStatus} -> ${payload.toStatus} transition for ${workOrder.orderNumber} in demo mode.`,
        data: payload
      });
    }

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        currentContractorId: true
      }
    });

    if (!workOrder) {
      return NextResponse.json({ message: "Work order not found." }, { status: 404 });
    }

    if (workOrder.status !== payload.fromStatus) {
      return NextResponse.json({ message: "Current status does not match request." }, { status: 409 });
    }

    if (
      guard.session.user.roles.includes("CONTRACTOR") &&
      guard.session.user.contractorId &&
      workOrder.currentContractorId !== guard.session.user.contractorId
    ) {
      return NextResponse.json({ message: "Contractor cannot update this work order." }, { status: 403 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.workOrder.update({
        where: { id },
        data: {
          status: payload.toStatus,
          latestSubmissionAt: payload.toStatus === "SUBMITTED" ? new Date() : undefined,
          finalSubmittedAt: payload.toStatus === "CLIENT_SUBMITTED" ? new Date() : undefined,
          completedAt: payload.toStatus === "COMPLETED" ? new Date() : undefined
        }
      });

      await tx.workOrderStatusHistory.create({
        data: {
          workOrderId: id,
          changedById: guard.session.user.id,
          fromStatus: payload.fromStatus,
          toStatus: payload.toStatus,
          reason: payload.reason?.trim() ? payload.reason : null
        }
      });

      const assignmentPatch = getAssignmentStatusPatch(payload.toStatus);

      if (!assignmentPatch) {
        return;
      }

      const latestAssignment = await tx.workOrderAssignment.findFirst({
        where: {
          workOrderId: id
        },
        orderBy: {
          sequence: "desc"
        },
        select: {
          id: true
        }
      });

      if (!latestAssignment) {
        return;
      }

      await tx.workOrderAssignment.update({
        where: {
          id: latestAssignment.id
        },
        data: assignmentPatch
      });
    });

    return NextResponse.json({
      message: `Work order ${workOrder.orderNumber} moved to ${payload.toStatus}.`
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function getAssignmentStatusPatch(toStatus: "ACCEPTED" | "COMPLETED" | "CANCELLED" | "ON_HOLD" | string) {
  switch (toStatus) {
    case "ACCEPTED":
      return {
        status: "ACCEPTED" as const,
        acceptedAt: new Date()
      };
    case "COMPLETED":
      return {
        status: "COMPLETED" as const
      };
    case "CANCELLED":
      return {
        status: "CANCELLED" as const
      };
    default:
      return null;
  }
}
