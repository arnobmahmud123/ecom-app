import { z } from "zod";

export const createProductReviewSchema = z.object({
  productId: z.string().cuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(10).max(1200),
});

export const voteReviewSchema = z.object({
  reviewId: z.string().cuid(),
  isHelpful: z.boolean(),
});
