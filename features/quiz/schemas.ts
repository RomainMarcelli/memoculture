import { z } from "zod";

export const quizStartSchema = z.object({
  categoryId: z.string().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  dueNow: z.boolean().optional().default(false),
  mixMode: z.boolean().optional().default(false),
  total: z.coerce.number().int().min(1).max(30).default(10)
});

export const quizSubmitSchema = z.object({
  sessionId: z.string().min(1),
  answers: z.array(
    z.object({
      knowledgeId: z.string().min(1),
      success: z.boolean(),
      candidateAnswer: z.string().optional(),
      expectedAnswer: z.string().optional(),
      outcome: z.enum(["correct", "almost", "incorrect", "idk"]).optional(),
      confidence: z.enum(["SURE", "MEDIUM", "GUESS"]).optional()
    })
  )
});
