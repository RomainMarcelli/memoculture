import { z } from "zod";

export const dailyGradeSchema = z.object({
  knowledgeId: z.string().min(1),
  grade: z.coerce.number().int().min(0).max(2)
});
