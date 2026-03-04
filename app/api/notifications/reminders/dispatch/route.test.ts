vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findMany: vi.fn()
    }
  }
}));

vi.mock("@/lib/notifications", () => ({
  getNotificationPreferences: vi.fn(),
  hasNotificationForDay: vi.fn(),
  createInAppNotification: vi.fn(),
  createNotificationEvent: vi.fn()
}));

vi.mock("@/lib/learning-insights", () => ({
  getLearningCoachSnapshot: vi.fn()
}));

vi.mock("@/lib/email", () => ({
  sendSmartReminderEmail: vi.fn()
}));

describe("POST /api/notifications/reminders/dispatch", () => {
  const previousSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.CRON_SECRET = "test-secret";
  });

  afterAll(() => {
    process.env.CRON_SECRET = previousSecret;
  });

  it("retourne 401 si le secret est invalide", async () => {
    const { POST } = await import("@/app/api/notifications/reminders/dispatch/route");
    const response = await POST(
      new Request("http://localhost/api/notifications/reminders/dispatch", {
        method: "POST",
        headers: { "x-cron-secret": "bad-secret" }
      })
    );

    expect(response.status).toBe(401);
  });

  it("envoie les rappels in-app et email pour les users eligibles", async () => {
    const { prisma } = await import("@/lib/prisma");
    const { getNotificationPreferences, hasNotificationForDay, createInAppNotification, createNotificationEvent } =
      await import("@/lib/notifications");
    const { getLearningCoachSnapshot } = await import("@/lib/learning-insights");
    const { sendSmartReminderEmail } = await import("@/lib/email");

    const currentHour = new Date().getHours();

    vi.mocked(prisma.user.findMany).mockResolvedValue([
      { id: "u1", email: "u1@example.com", name: "U1" },
      { id: "u2", email: "u2@example.com", name: "U2" }
    ] as never);
    vi.mocked(getNotificationPreferences)
      .mockResolvedValueOnce({ inAppEnabled: true, emailEnabled: true })
      .mockResolvedValueOnce({ inAppEnabled: true, emailEnabled: false });
    vi.mocked(hasNotificationForDay).mockResolvedValue(false);
    vi.mocked(getLearningCoachSnapshot)
      .mockResolvedValueOnce({
        reminder: { hour: currentHour, label: "19h00", confidence: "medium" },
        smartGoal: { answersTarget: 15, dueReviewsTarget: 12, newCardsTarget: 3 }
      } as never)
      .mockResolvedValueOnce({
        reminder: { hour: currentHour + 1, label: "20h00", confidence: "medium" },
        smartGoal: { answersTarget: 12, dueReviewsTarget: 10, newCardsTarget: 2 }
      } as never);
    vi.mocked(createInAppNotification).mockResolvedValue(1 as never);
    vi.mocked(sendSmartReminderEmail).mockResolvedValue({ ok: true } as never);
    vi.mocked(createNotificationEvent).mockResolvedValue(2 as never);

    const { POST } = await import("@/app/api/notifications/reminders/dispatch/route");
    const response = await POST(
      new Request("http://localhost/api/notifications/reminders/dispatch", {
        method: "POST",
        headers: { "x-cron-secret": "test-secret" }
      })
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.processed).toBe(1);
    expect(payload.inAppSent).toBe(1);
    expect(payload.emailSent).toBe(1);
    expect(createInAppNotification).toHaveBeenCalledTimes(1);
    expect(sendSmartReminderEmail).toHaveBeenCalledTimes(1);
  });
});
