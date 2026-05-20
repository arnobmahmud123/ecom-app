import { z } from "zod";

export const imageCandidateSchema = z.object({
  productId: z.string().cuid().optional().nullable(),
  sourceUrl: z.string().url(),
  sourcePageUrl: z.string().url().optional().nullable(),
  attribution: z.string().optional().nullable(),
  licenseType: z.enum(["UNKNOWN", "MANUFACTURER", "CREATIVE_COMMONS", "PUBLIC_DOMAIN", "OTHER"]),
  reviewNotes: z.string().optional().nullable(),
});

export const imageReviewSchema = z.object({
  candidateId: z.string().cuid(),
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNotes: z.string().optional().nullable(),
  productId: z.string().cuid().optional().nullable(),
  makePrimary: z.boolean().optional().default(true),
});
