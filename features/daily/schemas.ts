import { z } from "zod";

export const dailyGradeSchema = z.object({
  knowledgeId: z.string().min(1),
  answer: z.string().min(1)
});
