import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    knowledge: {
      findMany: vi.fn(),
      update: vi.fn()
    },
    quizSession: {
      findFirst: vi.fn(),
      update: vi.fn()
    },
    quizAnswer: {
      createMany: vi.fn()
    },
    $transaction: vi.fn()
  }
}));

vi.mock("@/lib/gamification", () => ({
  upsertStreakEntry: vi.fn(),
  grantBadgesIfEligible: vi.fn()
}));

vi.mock("@/lib/answer-history", () => ({
  saveAnswerHistoryBatch: vi.fn()
}));

describe("POST /api/quiz/submit", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("retourne 401 si utilisateur non connecte", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValueOnce(null);

    const { POST } = await import("@/app/api/quiz/submit/route");
    const response = await POST(
      new Request("http://localhost/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({ sessionId: "s1", answers: [] })
      })
    );

    expect(response.status).toBe(401);
  });

  it("compte les reponses almost comme des succes quand success=true dans le payload", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");
    const { upsertStreakEntry, grantBadgesIfEligible } = await import("@/lib/gamification");
    const { saveAnswerHistoryBatch } = await import("@/lib/answer-history");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.quizSession.findFirst).mockResolvedValue({
      id: "s1",
      userId: "u1",
      score: 0,
      total: 0,
      ratio: 0,
      createdAt: new Date()
    });
    vi.mocked(prisma.quizSession.update).mockResolvedValue({} as never);
    vi.mocked(prisma.quizAnswer.createMany).mockResolvedValue({ count: 3 } as never);
    vi.mocked(prisma.knowledge.findMany).mockResolvedValue([
      { id: "k1", answer: "a1", repetitionLevel: 0, successRate: 0 },
      { id: "k2", answer: "a2", repetitionLevel: 0, successRate: 0 },
      { id: "k3", answer: "a3", repetitionLevel: 0, successRate: 0 }
    ] as never);
    vi.mocked(prisma.knowledge.update).mockResolvedValue({} as never);
    vi.mocked(prisma.$transaction).mockResolvedValue([]);
    vi.mocked(upsertStreakEntry).mockResolvedValue(undefined);
    vi.mocked(grantBadgesIfEligible).mockResolvedValue([]);
    vi.mocked(saveAnswerHistoryBatch).mockResolvedValue(undefined);

    // k2 représente une réponse "almost" déjà convertie en success=true côté UI.
    const answers = [
      { knowledgeId: "k1", success: true },
      { knowledgeId: "k2", success: true },
      { knowledgeId: "k3", success: false }
    ];

    const { POST } = await import("@/app/api/quiz/submit/route");
    const response = await POST(
      new Request("http://localhost/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({ sessionId: "s1", answers })
      })
    );

    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      score: 2,
      total: 3,
      ratio: 0.667
    });
    expect(prisma.quizSession.update).toHaveBeenCalledWith({
      where: { id: "s1" },
      data: { score: 2, total: 3, ratio: 0.667 }
    });
    expect(prisma.quizAnswer.createMany).toHaveBeenCalledWith({
      data: [
        { sessionId: "s1", knowledgeId: "k1", success: true },
        { sessionId: "s1", knowledgeId: "k2", success: true },
        { sessionId: "s1", knowledgeId: "k3", success: false }
      ]
    });
    expect(prisma.knowledge.update).toHaveBeenCalledTimes(3);
    expect(saveAnswerHistoryBatch).toHaveBeenCalledTimes(1);
    expect(upsertStreakEntry).toHaveBeenCalledWith("u1", 2);
  });
});
