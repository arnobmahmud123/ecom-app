import { z } from "zod";

import {
  workOrderAttachmentCategories,
  workOrderNoteVisibilities,
  workOrderPriorities,
  workOrderServiceTypes,
  workOrderStatuses,
  workOrderTaskPriorities,
  workOrderTaskStatuses
} from "@/features/work-orders/domain";

export const workOrderSchema = z.object({
  orderNumber: z.string().min(3),
  clientId: z.string().min(3),
  serviceType: z.enum(workOrderServiceTypes),
  priority: z.enum(workOrderPriorities),
  status: z.enum(workOrderStatuses),
  address1: z.string().min(4),
  city: z.string().min(2),
  stateCode: z.string().min(2).max(2),
  postalCode: z.string().min(5),
  instructions: z.string().min(10)
});

export type WorkOrderFormValues = z.infer<typeof workOrderSchema>;

export const workOrderNoteSchema = z.object({
  visibility: z.enum(workOrderNoteVisibilities),
  body: z.string().min(6).max(2_000)
});

export type WorkOrderNoteFormValues = z.infer<typeof workOrderNoteSchema>;

export const workOrderAttachmentSchema = z.object({
  category: z.enum(workOrderAttachmentCategories),
  fileName: z.string().min(3).max(255),
  fileType: z.string().max(120).optional().or(z.literal("")),
  fileSize: z.coerce.number().int().min(0).max(25_000_000).optional()
});

export type WorkOrderAttachmentFormValues = z.infer<typeof workOrderAttachmentSchema>;

export const workOrderTransitionSchema = z.object({
  fromStatus: z.enum(workOrderStatuses),
  toStatus: z.enum(workOrderStatuses),
  reason: z.string().max(1_000).optional().or(z.literal(""))
});

export type WorkOrderTransitionFormValues = z.infer<typeof workOrderTransitionSchema>;

export const workOrderTaskSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(2_000).optional().or(z.literal("")),
  assignedToId: z.string().max(255).optional().or(z.literal("")),
  priority: z.enum(workOrderTaskPriorities),
  status: z.enum(workOrderTaskStatuses),
  dueAt: z.string().max(64).optional().or(z.literal(""))
});

export type WorkOrderTaskFormValues = z.infer<typeof workOrderTaskSchema>;
