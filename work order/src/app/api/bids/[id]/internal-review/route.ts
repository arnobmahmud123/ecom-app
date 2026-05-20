import { NextResponse } from "next/server";

import { bidInternalReviewSchema } from "@/features/bids/schema";
import { canReviewBid } from "@/features/bids/domain";
import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { recordAuditLog } from "@/server/audit-logs";
import { getBidWorkflowContext } from "@/server/bids";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("bids.manage");

    if ("error" in guard) {
      return guard.error;
    }

    if (!canReviewBid(guard.session.user)) {
      return NextResponse.json({ message: "You cannot perform internal bid reviews." }, { status: 403 });
    }

    const { id } = await params;
    const payload = bidInternalReviewSchema.parse(await request.json());
    const bid = await getBidWorkflowContext(id, guard.session.user);

    if (!bid) {
      return NextResponse.json({ message: "Bid not found." }, { status: 404 });
    }

    if (bid.internalReviewStatus !== "PENDING") {
      return NextResponse.json(
        { message: "This bid is no longer awaiting internal review." },
        { status: 409 }
      );
    }

    if (isDemoModeEnabled()) {
      return NextResponse.json({
        message: `Validated ${payload.decision.toLowerCase()} review for ${bid.orderNumber} in demo mode.`
      });
    }

    const now = new Date();
    const isApproved = payload.decision === "APPROVED";
    const nextStatus = isApproved ? "APPROVED" : payload.decision === "CHANGES_REQUESTED" ? "REVISED" : "REJECTED";
    const nextClientStatus = isApproved && bid.requiresClientApproval ? "READY" : "NOT_REQUIRED";

    await prisma.$transaction(async (tx) => {
      await tx.bid.update({
        where: { id: bid.id },
        data: {
          status: nextStatus,
          internalReviewStatus: payload.decision,
          clientSubmissionStatus: nextClientStatus,
          internalReviewNote: payload.note?.trim() ? payload.note : null,
          reviewedById: guard.session.user.id,
          reviewedAt: now
        }
      });

      if (isApproved && !bid.requiresClientApproval) {
        await tx.workOrder.update({
          where: { id: bid.workOrderId },
          data: {
            approvedAmountCents: bid.amountCents
          }
        });
      }

      if (!isApproved && bid.workOrderStatus !== "REBID_REQUIRED") {
        await tx.workOrder.update({
          where: { id: bid.workOrderId },
          data: {
            status: "REBID_REQUIRED"
          }
        });

        await tx.workOrderStatusHistory.create({
          data: {
            workOrderId: bid.workOrderId,
            changedById: guard.session.user.id,
            fromStatus: bid.workOrderStatus,
            toStatus: "REBID_REQUIRED",
            reason: payload.note?.trim() ? payload.note : "Bid review requires rebid."
          }
        });
      }

      await recordAuditLog(tx, {
        actorId: guard.session.user.id,
        workOrderId: bid.workOrderId,
        entityType: "Bid",
        entityId: bid.id,
        action: "STATUS_CHANGE",
        summary: `${payload.decision === "APPROVED" ? "Approved" : payload.decision === "CHANGES_REQUESTED" ? "Requested changes for" : "Rejected"} bid ${bid.id}.`,
        metadata: {
          decision: payload.decision,
          nextStatus,
          nextClientSubmissionStatus: nextClientStatus,
          note: payload.note?.trim() ? payload.note : null
        }
      });
    });

    return NextResponse.json({
      message: `Bid ${bid.id} ${payload.decision === "APPROVED" ? "approved" : payload.decision === "CHANGES_REQUESTED" ? "sent back for changes" : "rejected"}.`
    });
  } catch (error) {
    return handleApiError(error);
  }
}
