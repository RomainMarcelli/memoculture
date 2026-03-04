import { NextResponse } from "next/server";
import { z } from "zod";
import { getNotificationPreferences, upsertNotificationPreferences } from "@/lib/notifications";
import { requireUserId, unauthorized } from "@/lib/http";

const updatePreferencesSchema = z.object({
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional()
});

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const prefs = await getNotificationPreferences(userId);
  return NextResponse.json(prefs);
}

export async function PATCH(request: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsed = updatePreferencesSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const current = await getNotificationPreferences(userId);
  const next = {
    inAppEnabled: parsed.data.inAppEnabled ?? current.inAppEnabled,
    emailEnabled: parsed.data.emailEnabled ?? current.emailEnabled
  };

  await upsertNotificationPreferences(userId, next);
  return NextResponse.json(next);
}
