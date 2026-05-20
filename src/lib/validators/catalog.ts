import { z } from "zod";
import slugify from "slugify";

const catalogImportSources = ["MEDEX", "AROGGA"] as const;
const couponTypes = ["PERCENTAGE", "FIXED"] as const;
const bannerPositions = ["HOME_HERO", "HOME_STRIP", "SIDEBAR"] as const;

function makeOptionalSlug(value?: string) {
  if (!value) return undefined;
  const slug = slugify(value, { lower: true, strict: true, trim: true });
  return slug || undefined;
}

export const namedEntitySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(5000).optional(),
  imageUrl: z.string().trim().url().optional(),
  country: z.string().trim().max(120).optional(),
  isActive: z.boolean().optional(),
});

export function finalizeNamedEntityInput(value: z.infer<typeof namedEntitySchema>) {
  return {
    ...value,
    slug: value.slug?.trim() || makeOptionalSlug(value.name) || slugify(value.name, { lower: true, strict: true, trim: true }),
  };
}

export const supplierInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contactName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().optional(),
  address: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

export const couponInputSchema = z.object({
  code: z.string().trim().min(3).max(50),
  type: z.enum(couponTypes),
  value: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().nonnegative().optional(),
  maxDiscount: z.coerce.number().nonnegative().optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  usageLimit: z.coerce.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

export function finalizeCouponInput(value: z.infer<typeof couponInputSchema>) {
  return {
    ...value,
    code: value.code.toUpperCase(),
    startsAt: new Date(value.startsAt),
    endsAt: new Date(value.endsAt),
  };
}

export const bannerInputSchema = z.object({
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(300).optional(),
  imageUrl: z.string().trim().url().optional(),
  href: z.string().trim().url().optional(),
  position: z.enum(bannerPositions).optional().default("HOME_HERO"),
  isActive: z.boolean().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
});

export function finalizeBannerInput(value: z.infer<typeof bannerInputSchema>) {
  return {
    ...value,
    startAt: value.startAt ? new Date(value.startAt) : undefined,
    endAt: value.endAt ? new Date(value.endAt) : undefined,
  };
}

export const catalogImportCreateSchema = z.object({
  source: z.enum(catalogImportSources),
  urls: z.array(z.string().url()).min(1).max(2000),
  batchSize: z.number().int().min(1).max(100).optional().default(25),
  maxAttempts: z.number().int().min(1).max(10).optional().default(3),
  processNow: z.boolean().optional().default(true),
  maxConcurrency: z.number().int().min(1).max(5).optional().default(2),
  delayMs: z.number().int().min(200).max(10000).optional().default(600),
});

export const catalogImportJobActionSchema = z.object({
  jobId: z.string().cuid(),
  action: z.enum(["PROCESS", "RESUME", "ROLLBACK"]),
  maxConcurrency: z.number().int().min(1).max(5).optional(),
  delayMs: z.number().int().min(200).max(10000).optional(),
  limit: z.number().int().min(1).max(500).optional(),
});

export const catalogReviewActionSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT", "MARK_DUPLICATE", "MERGE", "PUBLISH"]),
    recordIds: z.array(z.string().cuid()).min(1).max(100),
    notes: z.string().trim().max(4000).optional(),
    duplicateMedicineId: z.string().cuid().optional(),
    mergeTargetMedicineId: z.string().cuid().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.action === "MARK_DUPLICATE" && !value.duplicateMedicineId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["duplicateMedicineId"],
        message: "A duplicate medicine target is required.",
      });
    }

    if (value.action === "MERGE" && !value.mergeTargetMedicineId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mergeTargetMedicineId"],
        message: "A merge target medicine is required.",
      });
    }
  });

export const prescriptionReviewSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  pharmacistNote: z.string().trim().max(4000).optional(),
  expiresAt: z.string().datetime().optional(),
});

export const catalogSearchSchema = z.object({
  q: z.string().trim().max(200).optional(),
  source: z.string().trim().max(40).optional(),
  manufacturerId: z.string().cuid().optional(),
  genericId: z.string().cuid().optional(),
  brandId: z.string().cuid().optional(),
  prescriptionRequired: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .optional()
    .transform((value) => {
      if (typeof value === "boolean") return value;
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(24),
});
