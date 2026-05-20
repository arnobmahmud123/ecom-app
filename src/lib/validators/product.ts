import { ProductType } from "@prisma/client";
import { z } from "zod";

export const productInputSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(3),
  slug: z.string().min(2),
  barcode: z.string().optional().nullable(),
  strength: z.string().optional().nullable(),
  dosageForm: z.string().optional().nullable(),
  packSize: z.string().optional().nullable(),
  mrp: z.coerce.number().positive(),
  salePrice: z.coerce.number().positive(),
  prescriptionRequired: z.coerce.boolean().default(false),
  type: z.nativeEnum(ProductType),
  reorderThreshold: z.coerce.number().int().min(1).max(2000),
  categoryId: z.string().cuid(),
  brandId: z.string().cuid(),
  genericId: z.string().cuid(),
  companyId: z.string().cuid(),
  description: z.string().optional().nullable(),
  indications: z.string().optional().nullable(),
  pharmacology: z.string().optional().nullable(),
  dosageAdministration: z.string().optional().nullable(),
  dosageDisclaimer: z.string().optional().nullable(),
  sideEffectsDisclaimer: z.string().optional().nullable(),
  contraindications: z.string().optional().nullable(),
  interactions: z.string().optional().nullable(),
  pregnancyLactation: z.string().optional().nullable(),
  precautionsWarnings: z.string().optional().nullable(),
  therapeuticClass: z.string().optional().nullable(),
  storageConditions: z.string().optional().nullable(),
  sourceUrl: z.string().url().optional().nullable(),
});

export type ProductInput = z.infer<typeof productInputSchema>;
