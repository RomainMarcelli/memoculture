import { registerSchema } from "@/features/auth/schemas";

describe("registerSchema", () => {
  it("valide un email et mot de passe conformes", () => {
    const parsed = registerSchema.safeParse({
      email: "test@example.com",
      password: "Password123",
      name: "Romain"
    });

    expect(parsed.success).toBe(true);
  });

  it("rejette un mot de passe trop court", () => {
    const parsed = registerSchema.safeParse({
      email: "test@example.com",
      password: "123",
      name: "Romain"
    });

    expect(parsed.success).toBe(false);
  });
});
