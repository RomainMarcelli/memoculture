import { NextResponse } from "next/server";

vi.mock("@/lib/auth", () => ({
  getAuthSession: vi.fn()
}));

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    knowledge: {
      create: vi.fn()
    }
  }
}));

vi.mock("@/lib/gamification", () => ({
  upsertStreakEntry: vi.fn()
}));

vi.mock("@/lib/duplicate-detection", () => ({
  findSimilarKnowledgeForUser: vi.fn().mockResolvedValue(null)
}));

describe("POST /api/knowledge", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("refuse un joueur sans droit createur", async () => {
    const { getAuthSession } = await import("@/lib/auth");
    vi.mocked(getAuthSession).mockResolvedValue({
      user: { id: "u1", email: "player@example.com", role: "PLAYER" }
    } as never);

    const { POST } = await import("@/app/api/knowledge/route");
    const response = await POST(
      new Request("http://localhost/api/knowledge", {
        method: "POST",
        body: JSON.stringify({ title: "Question valide", answer: "Reponse", tags: [] })
      })
    );

    expect(response.status).toBe(403);
  });

  it("cree une question pour un createur", async () => {
    const { getAuthSession } = await import("@/lib/auth");
    const { prisma } = await import("@/lib/prisma");
    const { upsertStreakEntry } = await import("@/lib/gamification");

    vi.mocked(getAuthSession).mockResolvedValue({
      user: { id: "u1", email: "creator@example.com", role: "CREATOR" }
    } as never);
    vi.mocked(prisma.knowledge.create).mockResolvedValue({
      id: "k1",
      title: "Question valide",
      answer: "Reponse",
      content: "Question valide",
      category: null
    } as never);
    vi.mocked(upsertStreakEntry).mockResolvedValue(undefined);

    const { POST } = await import("@/app/api/knowledge/route");
    const response = await POST(
      new Request("http://localhost/api/knowledge", {
        method: "POST",
        body: JSON.stringify({ title: "Question valide", answer: "Reponse", tags: [] })
      })
    );

    expect(response.status).toBe(201);
    expect(prisma.knowledge.create).toHaveBeenCalledTimes(1);
    expect(upsertStreakEntry).toHaveBeenCalledWith("u1", 1);
  });
});
