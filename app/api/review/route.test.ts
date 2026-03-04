import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/review-insights", () => ({
  listRecentFailedKnowledge: vi.fn(),
  getErrorAnalysisSummary: vi.fn()
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    knowledge: {
      findMany: vi.fn()
    }
  }
}));

describe("GET /api/review", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("retourne 401 si utilisateur non connecte", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValue(null);

    const { GET } = await import("@/app/api/review/route");
    const response = await GET(new Request("http://localhost/api/review") as never);

    expect(response.status).toBe(401);
  });

  it("inclut l'analyse des erreurs en mode errors", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { listRecentFailedKnowledge, getErrorAnalysisSummary } = await import("@/lib/review-insights");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(listRecentFailedKnowledge).mockResolvedValue([
      { id: "k1", title: "Q1", content: "C1", category: null, failCount: 2, lastFailedAt: new Date() }
    ] as never);
    vi.mocked(getErrorAnalysisSummary).mockResolvedValue({
      windowDays: 14,
      total: 3,
      counts: {
        orthographe: 1,
        oubli_partiel: 1,
        confusion_notion: 1,
        aucune_reponse: 0
      },
      dominant: "orthographe",
      dominantTip: "Tip"
    } as never);

    const { GET } = await import("@/app/api/review/route");
    const request = {
      nextUrl: new URL("http://localhost/api/review?mode=errors")
    } as never;
    const response = await GET(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.mode).toBe("errors");
    expect(payload.items).toHaveLength(1);
    expect(payload.analysis).toMatchObject({
      total: 3,
      dominant: "orthographe"
    });
  });
});
