import { z } from "zod";

export const exploreQuerySchema = z.object({
  category: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  amount: z.coerce.number().int().min(1).max(20).default(10)
});

export const saveExternalQuestionSchema = z.object({
  question: z.string().min(5),
  answer: z.string().min(1),
  category: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional()
});
