import { NextResponse } from "next/server";
import { sendSmartReminderEmail } from "@/lib/email";
import { getLearningCoachSnapshot } from "@/lib/learning-insights";
import {
  createInAppNotification,
  createNotificationEvent,
  getNotificationPreferences,
  hasNotificationForDay
} from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

function isAuthorizedCronRequest(request: Request) {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return process.env.NODE_ENV !== "production";
  }
  const provided = request.headers.get("x-cron-secret");
  return provided === expected;
}

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ message: "Acces non autorise" }, { status: 401 });
  }

  const now = new Date();
  const currentHour = now.getHours();
  const dayKey = now.toISOString().slice(0, 10);

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true
    }
  });

  let processed = 0;
  let skipped = 0;
  let inAppSent = 0;
  let emailSent = 0;
  let emailFailed = 0;

  for (const user of users) {
    const prefs = await getNotificationPreferences(user.id);
    if (!prefs.inAppEnabled && !prefs.emailEnabled) {
      skipped += 1;
      continue;
    }

    const [snapshot, alreadySentToday] = await Promise.all([
      getLearningCoachSnapshot(user.id),
      hasNotificationForDay({ userId: user.id, kind: "SMART_REMINDER", dayKey })
    ]);

    if (alreadySentToday || snapshot.reminder.hour !== currentHour) {
      skipped += 1;
      continue;
    }

    const title = "C'est l'heure de votre revision MemoCulture";
    const message = `Objectif: ${snapshot.smartGoal.answersTarget} reponses (${snapshot.smartGoal.dueReviewsTarget} dues + ${snapshot.smartGoal.newCardsTarget} nouvelles).`;

    if (prefs.inAppEnabled) {
      await createInAppNotification({
        userId: user.id,
        kind: "SMART_REMINDER",
        title,
        message,
        dayKey,
        metaText: `reminder=${snapshot.reminder.label}`
      });
      inAppSent += 1;
    }

    if (prefs.emailEnabled) {
      const emailResult = await sendSmartReminderEmail({
        to: user.email,
        name: user.name,
        reminderLabel: snapshot.reminder.label,
        answersTarget: snapshot.smartGoal.answersTarget,
        dueReviewsTarget: snapshot.smartGoal.dueReviewsTarget,
        newCardsTarget: snapshot.smartGoal.newCardsTarget
      });

      await createNotificationEvent({
        userId: user.id,
        kind: "SMART_REMINDER",
        channel: "EMAIL",
        title,
        message: emailResult.ok ? "Email de rappel envoye." : `Echec email: ${emailResult.error ?? "inconnu"}`,
        dayKey,
        metaText: `status=${emailResult.ok ? "sent" : "failed"}`
      });

      if (emailResult.ok) {
        emailSent += 1;
      } else {
        emailFailed += 1;
      }
    }

    processed += 1;
  }

  return NextResponse.json({
    ok: true,
    currentHour,
    users: users.length,
    processed,
    skipped,
    inAppSent,
    emailSent,
    emailFailed
  });
}
