import { z } from "zod";

export const medexImportInputSchema = z.object({
  urls: z.array(z.string().url()).min(1),
  dryRun: z.boolean().optional().default(false),
  maxConcurrency: z.number().int().min(1).max(5).optional().default(2),
  delayMs: z.number().int().min(300).max(10000).optional().default(1200),
});

export const medexBulkImportInputSchema = z.object({
  limit: z.number().int().min(1).max(5000).optional().default(1000),
  dryRun: z.boolean().optional().default(false),
  maxConcurrency: z.number().int().min(1).max(5).optional().default(2),
  delayMs: z.number().int().min(300).max(10000).optional().default(1200),
  discoverDelayMs: z.number().int().min(250).max(10000).optional().default(700),
  herbal: z.boolean().optional().default(false),
  alphaKeys: z.array(z.string().min(1).max(3)).optional(),
});

export const stagingReviewSchema = z.object({
  recordId: z.string().cuid(),
  status: z.enum(["APPROVED", "REJECTED", "DUPLICATE"]),
  notes: z.string().optional(),
  duplicateOfProductId: z.string().cuid().optional(),
});

export const productContentReviewSchema = z.object({
  status: z.enum(["NONE", "PENDING", "REVIEWED"]),
  indications: z.string().max(12000).optional(),
  notes: z.string().max(4000).optional(),
});
