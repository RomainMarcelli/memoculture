import { prisma } from "@/lib/prisma";

export type NotificationChannel = "IN_APP" | "EMAIL";
export type NotificationKind = "SMART_REMINDER";

type NotificationRow = {
  id: number;
  user_id: string;
  kind: string;
  channel: string;
  title: string;
  message: string;
  day_key: string | null;
  read_at: Date | null;
  created_at: Date;
  meta_text: string | null;
};

export type NotificationItem = {
  id: number;
  userId: string;
  kind: NotificationKind;
  channel: NotificationChannel;
  title: string;
  message: string;
  dayKey: string | null;
  readAt: Date | null;
  createdAt: Date;
  metaText: string | null;
};

type PreferencesRow = {
  user_id: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
  updated_at: Date;
};

export type NotificationPreferences = {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  updatedAt?: Date;
};

let ensureTablesPromise: Promise<void> | null = null;

async function ensureNotificationTables() {
  if (ensureTablesPromise) return ensureTablesPromise;

  ensureTablesPromise = (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS notification_preferences (
        user_id TEXT PRIMARY KEY,
        in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
        email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS notification_events (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        channel TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        day_key TEXT NULL,
        read_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        meta_text TEXT NULL
      );
    `);

    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_notification_events_user_created ON notification_events(user_id, created_at DESC);`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_notification_events_user_read ON notification_events(user_id, read_at);`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_notification_events_user_kind_day ON notification_events(user_id, kind, day_key);`
    );
  })();

  return ensureTablesPromise;
}

function mapNotificationRow(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind as NotificationKind,
    channel: row.channel as NotificationChannel,
    title: row.title,
    message: row.message,
    dayKey: row.day_key,
    readAt: row.read_at,
    createdAt: row.created_at,
    metaText: row.meta_text
  };
}

export async function getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  await ensureNotificationTables();
  const rows = await prisma.$queryRaw<PreferencesRow[]>`
    SELECT user_id, in_app_enabled, email_enabled, updated_at
    FROM notification_preferences
    WHERE user_id = ${userId}
    LIMIT 1;
  `;

  const row = rows[0];
  if (!row) {
    return {
      inAppEnabled: true,
      emailEnabled: false
    };
  }

  return {
    inAppEnabled: row.in_app_enabled,
    emailEnabled: row.email_enabled,
    updatedAt: row.updated_at
  };
}

export async function upsertNotificationPreferences(userId: string, prefs: NotificationPreferences) {
  await ensureNotificationTables();
  await prisma.$executeRaw`
    INSERT INTO notification_preferences (user_id, in_app_enabled, email_enabled, updated_at)
    VALUES (${userId}, ${prefs.inAppEnabled}, ${prefs.emailEnabled}, NOW())
    ON CONFLICT (user_id)
    DO UPDATE SET
      in_app_enabled = EXCLUDED.in_app_enabled,
      email_enabled = EXCLUDED.email_enabled,
      updated_at = NOW();
  `;
}

export async function createNotificationEvent(input: {
  userId: string;
  kind: NotificationKind;
  channel: NotificationChannel;
  title: string;
  message: string;
  dayKey?: string | null;
  metaText?: string | null;
}) {
  await ensureNotificationTables();
  const rows = await prisma.$queryRaw<{ id: number }[]>`
    INSERT INTO notification_events (
      user_id,
      kind,
      channel,
      title,
      message,
      day_key,
      read_at,
      created_at,
      meta_text
    ) VALUES (
      ${input.userId},
      ${input.kind},
      ${input.channel},
      ${input.title},
      ${input.message},
      ${input.dayKey ?? null},
      ${input.channel === "IN_APP" ? null : new Date()},
      NOW(),
      ${input.metaText ?? null}
    )
    RETURNING id;
  `;
  return rows[0]?.id ?? null;
}

export async function createInAppNotification(input: {
  userId: string;
  kind: NotificationKind;
  title: string;
  message: string;
  dayKey?: string | null;
  metaText?: string | null;
}) {
  return createNotificationEvent({
    ...input,
    channel: "IN_APP"
  });
}

export async function hasNotificationForDay(input: { userId: string; kind: NotificationKind; dayKey: string }) {
  await ensureNotificationTables();
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint as count
    FROM notification_events
    WHERE user_id = ${input.userId}
      AND kind = ${input.kind}
      AND day_key = ${input.dayKey};
  `;
  return Number(rows[0]?.count ?? 0) > 0;
}

export async function listInAppNotifications(input: { userId: string; limit?: number }) {
  await ensureNotificationTables();
  const limit = input.limit ?? 30;
  const rows = await prisma.$queryRaw<NotificationRow[]>`
    SELECT
      id,
      user_id,
      kind,
      channel,
      title,
      message,
      day_key,
      read_at,
      created_at,
      meta_text
    FROM notification_events
    WHERE user_id = ${input.userId}
      AND channel = 'IN_APP'
    ORDER BY created_at DESC
    LIMIT ${limit};
  `;
  return rows.map(mapNotificationRow);
}

export async function countUnreadInAppNotifications(userId: string) {
  await ensureNotificationTables();
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint as count
    FROM notification_events
    WHERE user_id = ${userId}
      AND channel = 'IN_APP'
      AND read_at IS NULL;
  `;
  return Number(rows[0]?.count ?? 0);
}

export async function markInAppNotificationRead(input: { userId: string; id: number }) {
  await ensureNotificationTables();
  await prisma.$executeRaw`
    UPDATE notification_events
    SET read_at = NOW()
    WHERE user_id = ${input.userId}
      AND id = ${input.id}
      AND channel = 'IN_APP'
      AND read_at IS NULL;
  `;
}

export async function markAllInAppNotificationsRead(userId: string) {
  await ensureNotificationTables();
  await prisma.$executeRaw`
    UPDATE notification_events
    SET read_at = NOW()
    WHERE user_id = ${userId}
      AND channel = 'IN_APP'
      AND read_at IS NULL;
  `;
}
