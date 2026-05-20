import { NextResponse } from "next/server";

import { bidClientSubmissionSchema } from "@/features/bids/schema";
import { canManageClientSubmission } from "@/features/bids/domain";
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

    if (!canManageClientSubmission(guard.session.user)) {
      return NextResponse.json({ message: "You cannot manage client bid submissions." }, { status: 403 });
    }

    const { id } = await params;
    const payload = bidClientSubmissionSchema.parse(await request.json());
    const bid = await getBidWorkflowContext(id, guard.session.user);

    if (!bid) {
      return NextResponse.json({ message: "Bid not found." }, { status: 404 });
    }

    if (!bid.requiresClientApproval) {
      return NextResponse.json(
        { message: "This bid does not require client approval." },
        { status: 409 }
      );
    }

    if (payload.action === "SUBMIT" && bid.internalReviewStatus !== "APPROVED") {
      return NextResponse.json(
        { message: "Only internally approved bids can be submitted to the client." },
        { status: 409 }
      );
    }

    if (payload.action === "SUBMIT" && bid.clientSubmissionStatus !== "READY") {
      return NextResponse.json(
        { message: "This bid is not ready for client submission." },
        { status: 409 }
      );
    }

    if (payload.action === "APPROVE" && bid.clientSubmissionStatus !== "SUBMITTED") {
      return NextResponse.json(
        { message: "Only client-submitted bids can be marked approved." },
        { status: 409 }
      );
    }

    if (
      payload.action === "REJECT" &&
      !["READY", "SUBMITTED"].includes(bid.clientSubmissionStatus)
    ) {
      return NextResponse.json(
        { message: "This bid is not awaiting a client decision." },
        { status: 409 }
      );
    }

    if (isDemoModeEnabled()) {
      return NextResponse.json({
        message: `Validated client ${payload.action.toLowerCase()} action for ${bid.orderNumber} in demo mode.`
      });
    }

    const now = new Date();

    await prisma.$transaction(async (tx) => {
      if (payload.action === "SUBMIT") {
        await tx.bid.update({
          where: { id: bid.id },
          data: {
            clientSubmissionStatus: "SUBMITTED",
            clientSubmissionNote: payload.note?.trim() ? payload.note : null,
            clientReference: payload.clientReference ?? bid.clientReference,
            clientSubmittedAt: now
          }
        });
      }

      if (payload.action === "APPROVE") {
        await tx.bid.update({
          where: { id: bid.id },
          data: {
            status: "APPROVED",
            clientSubmissionStatus: "APPROVED",
            clientSubmissionNote: payload.note?.trim() ? payload.note : null,
            clientReference: payload.clientReference ?? bid.clientReference,
            clientRespondedAt: now
          }
        });

        await tx.workOrder.update({
          where: { id: bid.workOrderId },
          data: {
            approvedAmountCents: bid.amountCents
          }
        });
      }

      if (payload.action === "REJECT") {
        await tx.bid.update({
          where: { id: bid.id },
          data: {
            status: "REJECTED",
            clientSubmissionStatus: "REJECTED",
            clientSubmissionNote: payload.note?.trim() ? payload.note : null,
            clientReference: payload.clientReference ?? bid.clientReference,
            clientRespondedAt: now
          }
        });

        if (bid.workOrderStatus !== "REBID_REQUIRED") {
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
              reason: payload.note?.trim() ? payload.note : "Client rejected the bid."
            }
          });
        }
      }

      await recordAuditLog(tx, {
        actorId: guard.session.user.id,
        workOrderId: bid.workOrderId,
        entityType: "Bid",
        entityId: bid.id,
        action: "STATUS_CHANGE",
        summary:
          payload.action === "SUBMIT"
            ? `Submitted bid ${bid.id} to client review.`
            : payload.action === "APPROVE"
              ? `Recorded client approval for bid ${bid.id}.`
              : `Recorded client rejection for bid ${bid.id}.`,
        metadata: {
          action: payload.action,
          clientReference: payload.clientReference ?? bid.clientReference ?? null,
          note: payload.note?.trim() ? payload.note : null
        }
      });
    });

    return NextResponse.json({
      message:
        payload.action === "SUBMIT"
          ? `Bid ${bid.id} submitted to the client.`
          : payload.action === "APPROVE"
            ? `Client approval recorded for bid ${bid.id}.`
            : `Client rejection recorded for bid ${bid.id}.`
    });
  } catch (error) {
    return handleApiError(error);
  }
}
