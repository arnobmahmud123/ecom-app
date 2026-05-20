import { NextResponse } from "next/server";

import { bidSchema } from "@/features/bids/schema";
import { calculateBidAmountFromLineItems, evaluateBidThreshold, parseBidFilters } from "@/features/bids/domain";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { recordAuditLog } from "@/server/audit-logs";
import { getBidCreationContext, getBidWorkflowContext, listBidsForView } from "@/server/bids";

export async function GET(request: Request) {
  try {
    const guard = await requireApiPermission("bids.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const url = new URL(request.url);
    const filters = parseBidFilters(Object.fromEntries(url.searchParams.entries()));
    const data = await listBidsForView(guard.session.user, filters);

    return NextResponse.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("bids.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const payload = bidSchema.parse(await request.json());
    const creationContext = await getBidCreationContext(payload.workOrderId, guard.session.user);

    if (!creationContext) {
      return NextResponse.json(
        { message: "Work order is not available for bid submission." },
        { status: 404 }
      );
    }

    let parentBid: Awaited<ReturnType<typeof getBidWorkflowContext>> | null = null;

    if (payload.parentBidId) {
      parentBid = await getBidWorkflowContext(payload.parentBidId, guard.session.user);

      if (!parentBid) {
        return NextResponse.json({ message: "Parent bid not found." }, { status: 404 });
      }

      if (parentBid.workOrderId !== payload.workOrderId) {
        return NextResponse.json(
          { message: "Rebid parent must belong to the same work order." },
          { status: 400 }
        );
      }
    }

    if (payload.type === "REBID") {
      if (!parentBid) {
        return NextResponse.json({ message: "Rebids require a prior bid." }, { status: 400 });
      }

      if (
        !["CHANGES_REQUESTED", "REJECTED"].includes(parentBid.internalReviewStatus) &&
        parentBid.clientSubmissionStatus !== "REJECTED"
      ) {
        return NextResponse.json(
          { message: "This bid is not currently eligible for rebid." },
          { status: 409 }
        );
      }
    }

    const amountCents = calculateBidAmountFromLineItems(payload.lineItems);
    const thresholdEvaluation = evaluateBidThreshold(amountCents, creationContext.thresholdAmountCents);

    if (isDemoModeEnabled()) {
      return NextResponse.json(
        {
          message: `Validated ${payload.type.toLowerCase()} submission for ${creationContext.orderNumber} in demo mode.`,
          data: {
            ...payload,
            contractorId: creationContext.contractorId,
            amountCents,
            thresholdAmountCents: thresholdEvaluation.thresholdAmountCents,
            requiresClientApproval: thresholdEvaluation.requiresClientApproval
          }
        },
        { status: 201 }
      );
    }

    const createdBid = await prisma.$transaction(async (tx) => {
      const bid = await tx.bid.create({
        data: {
          workOrderId: creationContext.workOrderId,
          contractorId: creationContext.contractorId,
          createdById: guard.session.user.id,
          parentBidId: payload.parentBidId ?? null,
          type: payload.type,
          status: "SUBMITTED",
          internalReviewStatus: "PENDING",
          clientSubmissionStatus: "NOT_REQUIRED",
          amountCents,
          reason: payload.reason,
          thresholdAmountCents: thresholdEvaluation.thresholdAmountCents,
          requiresClientApproval: thresholdEvaluation.requiresClientApproval,
          lineItems: {
            create: payload.lineItems.map((item, index) => ({
              lineCode: item.lineCode,
              description: item.description,
              quantity: item.quantity,
              unitPriceCents: item.unitPriceCents,
              totalPriceCents: item.quantity * item.unitPriceCents,
              sortOrder: index
            }))
          }
        }
      });

      await recordAuditLog(tx, {
        actorId: guard.session.user.id,
        workOrderId: creationContext.workOrderId,
        entityType: "Bid",
        entityId: bid.id,
        action: "CREATE",
        summary: `Submitted ${payload.type.toLowerCase()} bid ${bid.id} for ${creationContext.orderNumber}.`,
        metadata: {
          type: payload.type,
          amountCents,
          thresholdAmountCents: thresholdEvaluation.thresholdAmountCents,
          requiresClientApproval: thresholdEvaluation.requiresClientApproval,
          parentBidId: payload.parentBidId ?? null
        }
      });

      return bid;
    });

    return NextResponse.json(
      {
        message: `Bid ${createdBid.id} submitted for internal review.`,
        data: createdBid
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
