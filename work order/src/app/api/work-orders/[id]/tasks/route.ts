import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { workOrderTaskSchema } from "@/features/work-orders/schema";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { demoUsers, demoWorkOrders } from "@/server/demo-data";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("tasks.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const payload = workOrderTaskSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      const workOrder = demoWorkOrders.find((item) => item.id === id);

      if (!workOrder) {
        return NextResponse.json({ message: "Work order not found." }, { status: 404 });
      }

      const assignee = payload.assignedToId
        ? demoUsers.find((user) => user.id === payload.assignedToId)
        : null;

      return NextResponse.json(
        {
          message: `Validated task payload for ${workOrder.orderNumber} in demo mode.`,
          data: {
            ...payload,
            assignedToName: assignee?.name ?? null
          }
        },
        { status: 201 }
      );
    }

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true
      }
    });

    if (!workOrder) {
      return NextResponse.json({ message: "Work order not found." }, { status: 404 });
    }

    const assignedToId = payload.assignedToId || null;

    if (assignedToId) {
      const assignee = await prisma.user.findUnique({
        where: {
          id: assignedToId
        },
        select: {
          id: true
        }
      });

      if (!assignee) {
        return NextResponse.json({ message: "Assigned user not found." }, { status: 404 });
      }
    }

    const task = await prisma.workOrderTask.create({
      data: {
        workOrderId: id,
        createdById: guard.session.user.id,
        assignedToId,
        title: payload.title,
        description: payload.description || null,
        priority: payload.priority,
        status: payload.status,
        dueAt: parseDateTime(payload.dueAt)
      }
    });

    await prisma.auditLog.create({
      data: {
        actorId: guard.session.user.id,
        workOrderId: id,
        entityType: "work_order_task",
        entityId: task.id,
        action: "CREATE",
        summary: `Created task "${task.title}" on ${workOrder.orderNumber}.`,
        metadata: {
          assignedToId,
          priority: task.priority,
          status: task.status
        }
      }
    });

    return NextResponse.json({ message: "Task created.", data: task }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

function parseDateTime(value?: string) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
