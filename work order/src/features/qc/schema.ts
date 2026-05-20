import { z } from "zod";

export const qcReviewSchema = z.object({
  status: z.enum(["PENDING", "PASSED", "FAILED", "NEEDS_REVISION"]),
  score: z.coerce.number().int().min(0).max(100),
  summary: z.string().min(10)
});

export type QcReviewFormValues = z.infer<typeof qcReviewSchema>;
