import { z } from "zod";

import {
  contractorDocumentStatuses,
  contractorDocumentTypes,
  contractorStatuses
} from "@/features/contractors/domain";
import { workOrderServiceTypes } from "@/features/work-orders/domain";

export const contractorProfileSchema = z.object({
  companyName: z.string().min(3).max(160),
  contactName: z.string().min(3).max(120),
  email: z.string().email(),
  phone: z.string().min(7).max(40).optional().or(z.literal("")),
  status: z.enum(contractorStatuses),
  city: z.string().min(2).max(80).optional().or(z.literal("")),
  stateCode: z.string().min(2).max(2).optional().or(z.literal("")),
  postalCode: z.string().min(5).max(12).optional().or(z.literal("")),
  score: z.coerce.number().int().min(0).max(100),
  ratingAverage: z.coerce.number().min(0).max(5),
  ratingCount: z.coerce.number().int().min(0).max(100_000),
  onTimeRate: z.coerce.number().int().min(0).max(100),
  qcPassRate: z.coerce.number().int().min(0).max(100),
  callbackRate: z.coerce.number().int().min(0).max(100),
  averageTurnaroundHours: z.coerce.number().int().min(1).max(240).optional(),
  maxActiveAssignments: z.coerce.number().int().min(1).max(500),
  acceptsRushOrders: z.boolean(),
  acceptsOccupiedProperties: z.boolean(),
  isPreferred: z.boolean()
});

export type ContractorProfileFormValues = z.infer<typeof contractorProfileSchema>;

export const contractorCoverageAreaSchema = z.object({
  stateCode: z.string().min(2).max(2),
  county: z.string().max(80).optional().or(z.literal("")),
  postalCode: z.string().min(5).max(12).optional().or(z.literal(""))
});

export type ContractorCoverageAreaFormValues = z.infer<typeof contractorCoverageAreaSchema>;

export const contractorServiceCategorySchema = z.object({
  serviceType: z.enum(workOrderServiceTypes),
  proficiency: z.coerce.number().int().min(0).max(100),
  isPrimary: z.boolean()
});

export type ContractorServiceCategoryFormValues = z.infer<typeof contractorServiceCategorySchema>;

export const contractorComplianceDocumentSchema = z.object({
  type: z.enum(contractorDocumentTypes),
  status: z.enum(contractorDocumentStatuses),
  fileName: z.string().min(3).max(255),
  expiresAt: z.string().optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal(""))
});

export type ContractorComplianceDocumentFormValues = z.infer<typeof contractorComplianceDocumentSchema>;
