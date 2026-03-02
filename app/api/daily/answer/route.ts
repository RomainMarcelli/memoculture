import { NextResponse } from "next/server";
import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";
import { dailyGradeSchema } from "@/features/daily/schemas";
import { grantBadgesIfEligible, upsertStreakEntry } from "@/lib/gamification";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsed = dailyGradeSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const knowledge = await prisma.knowledge.findFirst({
    where: { id: parsed.data.knowledgeId, userId }
  });
  if (!knowledge) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const next = computeSpacedRepetition({
    repetitionLevel: knowledge.repetitionLevel,
    successRate: knowledge.successRate,
    grade: parsed.data.grade as 0 | 1 | 2
  });

  const [updated] = await Promise.all([
    prisma.knowledge.update({
      where: { id: knowledge.id },
      data: {
        repetitionLevel: next.repetitionLevel,
        successRate: next.successRate,
        nextReviewDate: next.nextReviewDate
      }
    }),
    prisma.dailyAnswer.create({
      data: {
        userId,
        knowledgeId: knowledge.id,
        grade: parsed.data.grade,
        repetitionGain: next.intervalDays
      }
    }),
    upsertStreakEntry(userId, 3)
  ]);

  const granted = await grantBadgesIfEligible(userId);

  return NextResponse.json({
    updated,
    grantedBadges: granted
  });
}
