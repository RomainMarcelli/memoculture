import { isNavItemActive } from "@/lib/navigation";

describe("isNavItemActive", () => {
  it("active strictement la route dashboard", () => {
    expect(isNavItemActive("/dashboard", "/dashboard")).toBe(true);
    expect(isNavItemActive("/dashboard/stats", "/dashboard")).toBe(false);
  });

  it("evite l'etat actif multiple entre savoir et ajout", () => {
    expect(isNavItemActive("/knowledge/new", "/knowledge")).toBe(false);
    expect(isNavItemActive("/knowledge/new", "/knowledge/new")).toBe(true);
  });

  it("active savoir pour detail mais pas pour autres routes", () => {
    expect(isNavItemActive("/knowledge/abc123", "/knowledge")).toBe(true);
    expect(isNavItemActive("/quiz", "/knowledge")).toBe(false);
  });
});
