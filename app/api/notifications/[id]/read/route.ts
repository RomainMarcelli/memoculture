import { NextResponse } from "next/server";
import { markInAppNotificationRead, countUnreadInAppNotifications } from "@/lib/notifications";
import { requireUserId, unauthorized } from "@/lib/http";

type RouteProps = {
  params: {
    id: string;
  };
};

export async function POST(_: Request, { params }: RouteProps) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const id = Number(params.id);
  if (!Number.isFinite(id) || id <= 0) {
    return NextResponse.json({ message: "Identifiant invalide" }, { status: 400 });
  }

  await markInAppNotificationRead({ userId, id });
  const unreadCount = await countUnreadInAppNotifications(userId);
  return NextResponse.json({ ok: true, unreadCount });
}
