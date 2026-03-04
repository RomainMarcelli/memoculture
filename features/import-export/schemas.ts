import { z } from "zod";

export const importSchema = z.object({
  items: z.array(
    z.object({
      title: z.string().min(1),
      content: z.string().min(1),
      answer: z.string().min(1),
      categoryName: z.string().min(1).optional(),
      subCategory: z.string().optional(),
      difficulty: z.number().int().min(1).max(5).optional(),
      tags: z.array(z.string()).default([]),
      dateReference: z.string().optional()
    })
  )
});

export const csvImportSchema = z.object({
  csv: z.string().min(1)
});
