import { ADMIN_EMAIL, canCreateQuestions, isAdminUser } from "@/lib/permissions";

describe("permissions", () => {
  it("reconnait explicitement un administrateur par role", () => {
    expect(isAdminUser("ADMIN", "x@y.com")).toBe(true);
  });

  it("reconnait l'administrateur par email", () => {
    expect(isAdminUser("PLAYER", ADMIN_EMAIL.toUpperCase())).toBe(true);
  });

  it("refuse un utilisateur standard", () => {
    expect(isAdminUser("PLAYER", "player@example.com")).toBe(false);
  });

  it("autorise la creation pour createur et admin", () => {
    expect(canCreateQuestions("CREATOR", "creator@example.com")).toBe(true);
    expect(canCreateQuestions("ADMIN", "admin@example.com")).toBe(true);
  });

  it("refuse la creation pour joueur", () => {
    expect(canCreateQuestions("PLAYER", "player@example.com")).toBe(false);
  });
});
