import { z } from "zod";

export const knowledgeSchema = z.object({
  title: z.string().min(5, "Question trop courte").max(150),
  content: z.string().min(5).max(1500),
  answer: z.string().min(1).max(1500),
  categoryId: z.string().min(1),
  subCategory: z.string().max(80).optional().or(z.literal("")),
  difficulty: z.coerce.number().int().min(1).max(5),
  dateReference: z.string().optional().or(z.literal("")),
  tags: z.array(z.string().min(1)).default([])
});

export type KnowledgeInput = z.infer<typeof knowledgeSchema>;

export const knowledgeFilterSchema = z.object({
  q: z.string().optional(),
  categoryId: z.string().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  sortBy: z.enum(["createdAt", "difficulty", "dateReference", "successRate"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  view: z.enum(["list", "card"]).default("card")
});
