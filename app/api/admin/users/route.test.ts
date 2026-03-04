import { NextResponse } from "next/server";

vi.mock("@/lib/auth", () => ({
  getAuthSession: vi.fn()
}));

vi.mock("@/lib/http", () => ({
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findMany: vi.fn()
    }
  }
}));

describe("GET /api/admin/users", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("refuse un utilisateur non admin", async () => {
    const { getAuthSession } = await import("@/lib/auth");
    vi.mocked(getAuthSession).mockResolvedValue({
      user: { id: "u1", email: "player@example.com", role: "PLAYER" }
    } as never);

    const { GET } = await import("@/app/api/admin/users/route");
    const response = await GET();
    expect(response.status).toBe(403);
  });

  it("retourne la liste pour l'admin", async () => {
    const { getAuthSession } = await import("@/lib/auth");
    const { prisma } = await import("@/lib/prisma");
    vi.mocked(getAuthSession).mockResolvedValue({
      user: { id: "u-admin", email: "r.marcelli31@gmail.com", role: "ADMIN" }
    } as never);
    vi.mocked(prisma.user.findMany).mockResolvedValue([
      { id: "u1", email: "a@a.com", name: "A", role: "PLAYER", createdAt: new Date() }
    ] as never);

    const { GET } = await import("@/app/api/admin/users/route");
    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.items).toHaveLength(1);
  });
});
