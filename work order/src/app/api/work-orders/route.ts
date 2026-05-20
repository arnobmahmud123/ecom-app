import { NextResponse } from "next/server";

import { workOrderSchema } from "@/features/work-orders/schema";
import { parseWorkOrderFilters } from "@/features/work-orders/domain";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { listWorkOrdersForView } from "@/server/work-orders";

export async function GET(request: Request) {
  try {
    const guard = await requireApiPermission("work-orders.view");

    if ("error" in guard) {
      return guard.error;
    }

    const { searchParams } = new URL(request.url);
    const filters = parseWorkOrderFilters({
      view: searchParams.get("view") ?? undefined,
      tracker: searchParams.get("tracker") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortDir: searchParams.get("sortDir") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      priority: searchParams.get("priority") ?? undefined,
      invoice: searchParams.get("invoice") ?? undefined,
      bid: searchParams.get("bid") ?? undefined,
      client: searchParams.get("client") ?? undefined,
      contractor: searchParams.get("contractor") ?? undefined,
      coordinator: searchParams.get("coordinator") ?? undefined,
      service: searchParams.get("service") ?? undefined,
      city: searchParams.get("city") ?? undefined,
      state: searchParams.get("state") ?? undefined,
      dueFrom: searchParams.get("dueFrom") ?? undefined,
      dueTo: searchParams.get("dueTo") ?? undefined,
      assignment: searchParams.get("assignment") ?? undefined,
      queue: searchParams.get("queue") ?? undefined,
      hasPhotos: searchParams.get("hasPhotos") ?? undefined
    });

    return NextResponse.json({ data: await listWorkOrdersForView(filters, guard.session.user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("work-orders.create");

    if ("error" in guard) {
      return guard.error;
    }

    const payload = workOrderSchema.parse(await request.json());

    if (isDemoModeEnabled()) {
      return NextResponse.json({
        message: "Work order payload validated in demo mode. Switch DEMO_MODE off to persist with Prisma.",
        data: payload
      });
    }

    const workOrder = await prisma.$transaction(async (tx) => {
      const createdWorkOrder = await tx.workOrder.create({
        data: {
          orderNumber: payload.orderNumber,
          clientId: payload.clientId,
          createdById: guard.session.user.id,
          importedById: guard.session.user.id,
          serviceType: payload.serviceType,
          priority: payload.priority,
          status: payload.status,
          address1: payload.address1,
          city: payload.city,
          stateCode: payload.stateCode,
          postalCode: payload.postalCode,
          instructions: payload.instructions
        }
      });

      await tx.workOrderStatusHistory.create({
        data: {
          workOrderId: createdWorkOrder.id,
          changedById: guard.session.user.id,
          fromStatus: null,
          toStatus: payload.status,
          reason: "Work order created."
        }
      });

      return createdWorkOrder;
    });

    return NextResponse.json({ message: "Work order created.", data: workOrder }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
