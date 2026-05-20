import { z } from "zod";

export const clientSchema = z.object({
  code: z.string().min(2).max(12).transform((value) => value.toUpperCase()),
  name: z.string().min(2),
  slug: z.string().min(2).transform((value) => value.toLowerCase()),
  primaryContactEmail: z.string().email(),
  billingEmail: z.string().email(),
  requiresQc: z.boolean(),
  defaultDueDays: z.coerce.number().int().min(1).max(30)
});

export type ClientFormValues = z.infer<typeof clientSchema>;
