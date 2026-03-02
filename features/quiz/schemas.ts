import { z } from "zod";

export const quizStartSchema = z.object({
  categoryId: z.string().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  total: z.coerce.number().int().min(1).max(30).default(10)
});

export const quizSubmitSchema = z.object({
  sessionId: z.string().min(1),
  answers: z.array(
    z.object({
      knowledgeId: z.string().min(1),
      success: z.boolean()
    })
  )
});
