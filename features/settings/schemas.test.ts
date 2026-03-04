import { updateProfileSchema, updateUserRoleSchema } from "@/features/settings/schemas";

describe("settings schemas", () => {
  it("accepte la preference d'affichage", () => {
    const parsed = updateProfileSchema.safeParse({ showKnowledgeDetails: true });
    expect(parsed.success).toBe(true);
  });

  it("rejette un role invalide", () => {
    const parsed = updateUserRoleSchema.safeParse({ role: "ROOT" });
    expect(parsed.success).toBe(false);
  });
});
