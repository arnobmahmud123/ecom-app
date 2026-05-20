import { z } from "zod";

export const assignmentSchema = z.object({
  contractorId: z.string().min(3),
  dueAt: z.string().min(5),
  message: z.string().min(5).max(280)
});

export type AssignmentFormValues = z.infer<typeof assignmentSchema>;
