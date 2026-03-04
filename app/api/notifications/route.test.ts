import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/notifications", () => ({
  listInAppNotifications: vi.fn(),
  countUnreadInAppNotifications: vi.fn(),
  markAllInAppNotificationsRead: vi.fn(),
  markInAppNotificationRead: vi.fn()
}));

describe("notifications API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("GET retourne liste + unread", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { listInAppNotifications, countUnreadInAppNotifications } = await import("@/lib/notifications");

    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(listInAppNotifications).mockResolvedValue([
      {
        id: 1,
        userId: "u1",
        kind: "SMART_REMINDER",
        channel: "IN_APP",
        title: "Rappel",
        message: "Revise",
        dayKey: "2026-03-04",
        readAt: null,
        createdAt: new Date(),
        metaText: null
      }
    ] as never);
    vi.mocked(countUnreadInAppNotifications).mockResolvedValue(1);

    const { GET } = await import("@/app/api/notifications/route");
    const request = {
      nextUrl: new URL("http://localhost/api/notifications?limit=10")
    } as never;
    const response = await GET(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.unreadCount).toBe(1);
    expect(payload.items).toHaveLength(1);
  });

  it("PATCH marque tout comme lu", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { markAllInAppNotificationsRead, countUnreadInAppNotifications } = await import("@/lib/notifications");
    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(markAllInAppNotificationsRead).mockResolvedValue(undefined);
    vi.mocked(countUnreadInAppNotifications).mockResolvedValue(0);

    const { PATCH } = await import("@/app/api/notifications/route");
    const response = await PATCH();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.unreadCount).toBe(0);
  });
});
