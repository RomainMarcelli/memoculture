import { NextRequest, NextResponse } from "next/server";
import {
  countUnreadInAppNotifications,
  listInAppNotifications,
  markAllInAppNotificationsRead
} from "@/lib/notifications";
import { requireUserId, unauthorized } from "@/lib/http";

export async function GET(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const rawLimit = request.nextUrl.searchParams.get("limit");
  const limit = rawLimit ? Number(rawLimit) : 30;
  const safeLimit = Number.isFinite(limit) ? Math.min(100, Math.max(1, limit)) : 30;

  const [items, unreadCount] = await Promise.all([
    listInAppNotifications({ userId, limit: safeLimit }),
    countUnreadInAppNotifications(userId)
  ]);

  return NextResponse.json({ items, unreadCount });
}

export async function PATCH() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  await markAllInAppNotificationsRead(userId);
  const unreadCount = await countUnreadInAppNotifications(userId);
  return NextResponse.json({ ok: true, unreadCount });
}
