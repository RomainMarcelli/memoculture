import { NextResponse } from "next/server";

vi.mock("@/lib/http", () => ({
  requireUserId: vi.fn(),
  unauthorized: vi.fn(() => NextResponse.json({ message: "Acces non autorise" }, { status: 401 }))
}));

vi.mock("@/lib/notifications", () => ({
  getNotificationPreferences: vi.fn(),
  upsertNotificationPreferences: vi.fn()
}));

describe("notifications preferences API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("GET retourne 401 si non connecte", async () => {
    const { requireUserId } = await import("@/lib/http");
    vi.mocked(requireUserId).mockResolvedValue(null);

    const { GET } = await import("@/app/api/notifications/preferences/route");
    const response = await GET();

    expect(response.status).toBe(401);
  });

  it("GET retourne les preferences", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { getNotificationPreferences } = await import("@/lib/notifications");
    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(getNotificationPreferences).mockResolvedValue({
      inAppEnabled: true,
      emailEnabled: false
    });

    const { GET } = await import("@/app/api/notifications/preferences/route");
    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toEqual({
      inAppEnabled: true,
      emailEnabled: false
    });
  });

  it("PATCH met a jour les preferences", async () => {
    const { requireUserId } = await import("@/lib/http");
    const { getNotificationPreferences, upsertNotificationPreferences } = await import("@/lib/notifications");
    vi.mocked(requireUserId).mockResolvedValue("u1");
    vi.mocked(getNotificationPreferences).mockResolvedValue({
      inAppEnabled: true,
      emailEnabled: false
    });
    vi.mocked(upsertNotificationPreferences).mockResolvedValue(undefined);

    const { PATCH } = await import("@/app/api/notifications/preferences/route");
    const response = await PATCH(
      new Request("http://localhost/api/notifications/preferences", {
        method: "PATCH",
        body: JSON.stringify({ emailEnabled: true })
      })
    );

    expect(response.status).toBe(200);
    expect(upsertNotificationPreferences).toHaveBeenCalledWith("u1", {
      inAppEnabled: true,
      emailEnabled: true
    });
  });
});
