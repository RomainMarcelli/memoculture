import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    knowledge: {
      findFirst: vi.fn(),
      update: vi.fn()
    },
    dailyAnswer: {
      create: vi.fn()
    }
  }
}));

vi.mock("@/lib/gamification", () => ({
  upsertStreakEntry: vi.fn(),
  grantBadgesIfEligible: vi.fn()
}));

describe("POST /api/daily/answer", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("retourne 401 si utilisateur non connecte", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValueOnce(null);

    const { POST } = await import("@/app/api/daily/answer/route");
    const response = await POST(
      new Request("http://localhost/api/daily/answer", {
        method: "POST",
        body: JSON.stringify({ knowledgeId: "k1", answer: "x" })
      })
    );

    expect(response.status).toBe(401);
  });

  it("valide correctement une reponse avec normalisation (casse, accents, ponctuation)", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");
    const { grantBadgesIfEligible } = await import("@/lib/gamification");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.knowledge.findFirst).mockResolvedValue({
      id: "k1",
      userId: "u1",
      answer: "École 1882",
      repetitionLevel: 0,
      successRate: 0,
      title: "t",
      content: "c",
      categoryId: null,
      subCategory: null,
      tags: [],
      difficulty: null,
      dateReference: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      nextReviewDate: new Date()
    });
    vi.mocked(prisma.knowledge.update).mockResolvedValue({} as never);
    vi.mocked(prisma.dailyAnswer.create).mockResolvedValue({} as never);
    vi.mocked(grantBadgesIfEligible).mockResolvedValue([]);

    const { POST } = await import("@/app/api/daily/answer/route");
    const response = await POST(
      new Request("http://localhost/api/daily/answer", {
        method: "POST",
        body: JSON.stringify({ knowledgeId: "k1", answer: "ecole-1882" })
      })
    );

    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.isCorrect).toBe(true);
    expect(payload.expectedAnswer).toBe("École 1882");
    expect(prisma.knowledge.update).toHaveBeenCalledTimes(1);
    expect(prisma.dailyAnswer.create).toHaveBeenCalledTimes(1);
  });
});
