import { z } from "zod";

export const knowledgeSchema = z.object({
  title: z.string().min(5, "Question trop courte").max(500),
  content: z.string().max(1500).optional(),
  answer: z.string().min(1).max(1500),
  categoryId: z.string().min(1).optional(),
  subCategory: z.string().max(80).optional().or(z.literal("")),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  tags: z.array(z.string().min(1)).optional().default([])
});

export type KnowledgeInput = z.infer<typeof knowledgeSchema>;

export const knowledgeUpdateSchema = z.object({
  title: z.string().min(5).max(500),
  answer: z.string().min(1).max(1500),
  content: z.string().max(1500).optional(),
  categoryId: z.string().min(1).nullable().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).nullable().optional(),
  subCategory: z.string().max(80).nullable().optional(),
  tags: z.array(z.string().min(1)).optional()
});

export const knowledgeFilterSchema = z.object({
  q: z.string().optional(),
  categoryId: z.string().optional(),
  difficulty: z.coerce.number().int().min(1).max(5).optional(),
  dueNow: z.enum(["true", "false"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  sortBy: z.enum(["createdAt", "difficulty", "dateReference", "successRate", "nextReviewDate"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc")
});
