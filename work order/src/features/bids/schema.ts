import { z } from "zod";

import {
  bidClientSubmissionStatuses,
  bidInternalReviewStatuses,
  bidTypes,
  calculateBidAmountFromLineItems
} from "@/features/bids/domain";

export const bidLineItemSchema = z.object({
  lineCode: z.string().trim().min(2).max(24),
  description: z.string().trim().min(3).max(200),
  quantity: z.coerce.number().int().min(1).max(999),
  unitPriceCents: z.coerce.number().int().min(1)
});

export const bidSchema = z
  .object({
    workOrderId: z.string().min(3),
    type: z.enum(bidTypes),
    parentBidId: z.string().min(3).optional(),
    reason: z.string().trim().min(5).max(500),
    lineItems: z.array(bidLineItemSchema).min(1).max(20)
  })
  .superRefine((value, ctx) => {
    if (value.type === "REBID" && !value.parentBidId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["parentBidId"],
        message: "Rebids must reference the prior bid."
      });
    }

    if (value.type !== "REBID" && value.parentBidId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["parentBidId"],
        message: "Parent bids can only be set for rebids."
      });
    }

    const amount = calculateBidAmountFromLineItems(value.lineItems);

    if (amount < 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lineItems"],
        message: "Bid total must be at least $1.00."
      });
    }
  });

export const bidInternalReviewSchema = z
  .object({
    decision: z.enum(["APPROVED", "CHANGES_REQUESTED", "REJECTED"]),
    note: z.string().trim().max(1000).optional()
  })
  .superRefine((value, ctx) => {
    if (value.decision !== "APPROVED" && !value.note) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "A review note is required when changes are requested or the bid is rejected."
      });
    }
  });

export const bidClientSubmissionSchema = z
  .object({
    action: z.enum(["SUBMIT", "APPROVE", "REJECT"]),
    note: z.string().trim().max(1000).optional(),
    clientReference: z.string().trim().max(120).optional()
  })
  .superRefine((value, ctx) => {
    if (value.action === "SUBMIT" && !value.clientReference?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["clientReference"],
        message: "Client reference is required when submitting a bid to the client."
      });
    }

    if (value.action === "REJECT" && !value.note?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "A client rejection note is required."
      });
    }
  });

export const bidFilterSchema = z.object({
  q: z.string().optional(),
  type: z.string().optional(),
  status: z.string().optional(),
  internal: z.string().optional(),
  client: z.string().optional(),
  queue: z.enum(["pending-review", "awaiting-client", "changes", "approved"]).optional()
});

export const bidStatusSnapshotSchema = z.object({
  internalReviewStatus: z.enum(bidInternalReviewStatuses),
  clientSubmissionStatus: z.enum(bidClientSubmissionStatuses)
});

export type BidLineItemFormValues = z.infer<typeof bidLineItemSchema>;
export type BidFormValues = z.infer<typeof bidSchema>;
export type BidInternalReviewFormValues = z.infer<typeof bidInternalReviewSchema>;
export type BidClientSubmissionFormValues = z.infer<typeof bidClientSubmissionSchema>;
