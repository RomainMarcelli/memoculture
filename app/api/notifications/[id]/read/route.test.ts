import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/notifications", () => ({
  markInAppNotificationRead: vi.fn(),
  countUnreadInAppNotifications: vi.fn()
}));

describe("POST /api/notifications/[id]/read", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("retourne 400 pour un id invalide", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValue("u1");

    const { POST } = await import("@/app/api/notifications/[id]/read/route");
    const response = await POST(new Request("http://localhost") as never, { params: { id: "abc" } });

    expect(response.status).toBe(400);
  });

  it("marque une notification lue", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { markInAppNotificationRead, countUnreadInAppNotifications } = await import("@/lib/notifications");
    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(markInAppNotificationRead).mockResolvedValue(undefined);
    vi.mocked(countUnreadInAppNotifications).mockResolvedValue(2);

    const { POST } = await import("@/app/api/notifications/[id]/read/route");
    const response = await POST(new Request("http://localhost") as never, { params: { id: "42" } });
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(markInAppNotificationRead).toHaveBeenCalledWith({ userId: "u1", id: 42 });
    expect(payload.unreadCount).toBe(2);
  });
});
