import { z } from "zod";

export const dailyGradeSchema = z.object({
  knowledgeId: z.string().min(1),
  answer: z.string().min(1),
  confidence: z.enum(["SURE", "MEDIUM", "GUESS"]).optional().default("MEDIUM"),
  idk: z.boolean().optional().default(false)
});
