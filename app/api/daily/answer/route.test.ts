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
      findFirst: vi.fn(),
      create: vi.fn()
    }
  }
}));

vi.mock("@/lib/gamification", () => ({
  upsertStreakEntry: vi.fn(),
  grantBadgesIfEligible: vi.fn()
}));

vi.mock("@/lib/answer-history", () => ({
  saveAnswerHistory: vi.fn()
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

  it("valide correctement une reponse avec normalisation", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");
    const { grantBadgesIfEligible } = await import("@/lib/gamification");
    const { saveAnswerHistory } = await import("@/lib/answer-history");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.knowledge.findFirst).mockResolvedValue({
      id: "k1",
      userId: "u1",
      answer: "Ecole 1882",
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
    vi.mocked(prisma.dailyAnswer.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.knowledge.update).mockResolvedValue({} as never);
    vi.mocked(prisma.dailyAnswer.create).mockResolvedValue({} as never);
    vi.mocked(grantBadgesIfEligible).mockResolvedValue([]);
    vi.mocked(saveAnswerHistory).mockResolvedValue(undefined);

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
    expect(payload.expectedAnswer).toBe("Ecole 1882");
    expect(payload.locked).toBe(true);
    expect(payload.alreadyAnswered).toBe(false);
    expect(payload.outcome).toBe("correct");
    expect(prisma.knowledge.update).toHaveBeenCalledTimes(1);
    expect(prisma.dailyAnswer.create).toHaveBeenCalledTimes(1);
  });

  it("verrouille la question si elle a deja ete repondue aujourd hui", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.knowledge.findFirst).mockResolvedValue({
      id: "k1",
      userId: "u1",
      answer: "Poisson",
      repetitionLevel: 0,
      successRate: 0,
      title: "Que peut manger un pesco-vegetarien ?",
      content: "Question",
      categoryId: null,
      subCategory: null,
      tags: [],
      difficulty: null,
      dateReference: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      nextReviewDate: new Date()
    });
    vi.mocked(prisma.dailyAnswer.findFirst).mockResolvedValue({
      id: "d1",
      userId: "u1",
      knowledgeId: "k1",
      grade: 0,
      answeredAt: new Date(),
      repetitionGain: 1
    });

    const { POST } = await import("@/app/api/daily/answer/route");
    const response = await POST(
      new Request("http://localhost/api/daily/answer", {
        method: "POST",
        body: JSON.stringify({ knowledgeId: "k1", answer: "poisson" })
      })
    );

    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.locked).toBe(true);
    expect(payload.alreadyAnswered).toBe(true);
    expect(prisma.knowledge.update).not.toHaveBeenCalled();
    expect(prisma.dailyAnswer.create).not.toHaveBeenCalled();
  });
});
