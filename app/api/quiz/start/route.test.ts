import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    knowledge: {
      findMany: vi.fn()
    },
    quizSession: {
      create: vi.fn()
    }
  }
}));

describe("POST /api/quiz/start", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("retourne 401 si non connecte", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValueOnce(null);

    const { POST } = await import("@/app/api/quiz/start/route");
    const response = await POST(
      new Request("http://localhost/api/quiz/start", {
        method: "POST",
        body: JSON.stringify({ total: 10 })
      })
    );

    expect(response.status).toBe(401);
  });

  it("filtre les questions dues quand dueNow=true", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.knowledge.findMany).mockResolvedValue([
      {
        id: "k1",
        title: "Q1",
        content: "Q1",
        answer: "R1",
        category: null
      }
    ] as never);
    vi.mocked(prisma.quizSession.create).mockResolvedValue({
      id: "s1",
      userId: "u1"
    } as never);

    const { POST } = await import("@/app/api/quiz/start/route");
    const response = await POST(
      new Request("http://localhost/api/quiz/start", {
        method: "POST",
        body: JSON.stringify({ dueNow: true, total: 5 })
      })
    );

    expect(response.status).toBe(200);
    expect(prisma.knowledge.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "u1",
          nextReviewDate: expect.objectContaining({
            lte: expect.any(Date)
          })
        })
      })
    );
  });

  it("compose une session mixte 80/20 (dues + nouvelles)", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.knowledge.findMany)
      .mockResolvedValueOnce([
        { id: "d1", title: "D1", content: "D1", answer: "R1", category: null },
        { id: "d2", title: "D2", content: "D2", answer: "R2", category: null },
        { id: "d3", title: "D3", content: "D3", answer: "R3", category: null },
        { id: "d4", title: "D4", content: "D4", answer: "R4", category: null }
      ] as never)
      .mockResolvedValueOnce([
        { id: "n1", title: "N1", content: "N1", answer: "R1", category: null }
      ] as never)
      .mockResolvedValueOnce([] as never);
    vi.mocked(prisma.quizSession.create).mockResolvedValue({
      id: "s-mix",
      userId: "u1"
    } as never);

    const { POST } = await import("@/app/api/quiz/start/route");
    const response = await POST(
      new Request("http://localhost/api/quiz/start", {
        method: "POST",
        body: JSON.stringify({ mixMode: true, total: 5 })
      })
    );

    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.items).toHaveLength(5);
    expect(prisma.knowledge.findMany).toHaveBeenCalledTimes(2);
  });
});
