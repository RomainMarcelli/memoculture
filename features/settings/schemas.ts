import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(40).optional(),
  showKnowledgeDetails: z.boolean().optional()
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["PLAYER", "CREATOR", "ADMIN"])
});
