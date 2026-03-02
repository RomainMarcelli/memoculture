import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "8 caractères minimum"),
  name: z.string().min(2).max(40).optional()
});

export type RegisterInput = z.infer<typeof registerSchema>;
