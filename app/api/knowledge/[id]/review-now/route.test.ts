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
    }
  }
}));

describe("POST /api/knowledge/[id]/review-now", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("retourne 401 si non connecte", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValue(null);

    const { POST } = await import("@/app/api/knowledge/[id]/review-now/route");
    const response = await POST(new Request("http://localhost/api/knowledge/k1/review-now", { method: "POST" }), {
      params: { id: "k1" }
    });

    expect(response.status).toBe(401);
  });

  it("remet la question en priorite de revision", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { prisma } = await import("@/lib/prisma");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(prisma.knowledge.findFirst).mockResolvedValue({
      id: "k1",
      repetitionLevel: 3,
      successRate: 70
    } as never);
    vi.mocked(prisma.knowledge.update).mockResolvedValue({
      id: "k1",
      repetitionLevel: 2,
      successRate: 65,
      nextReviewDate: new Date()
    } as never);

    const { POST } = await import("@/app/api/knowledge/[id]/review-now/route");
    const response = await POST(new Request("http://localhost/api/knowledge/k1/review-now", { method: "POST" }), {
      params: { id: "k1" }
    });

    expect(response.status).toBe(200);
    expect(prisma.knowledge.update).toHaveBeenCalledTimes(1);
    expect(prisma.knowledge.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "k1" },
        data: expect.objectContaining({
          repetitionLevel: 2,
          successRate: 65
        })
      })
    );
  });
});
