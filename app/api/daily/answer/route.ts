import { NextResponse } from "next/server";
import { isDailyAnswerCorrect } from "@/domain/services/answer-normalization";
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
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const knowledge = await prisma.knowledge.findFirst({
    where: { id: parsed.data.knowledgeId, userId }
  });
  if (!knowledge) {
    return NextResponse.json({ message: "Question introuvable" }, { status: 404 });
  }

  const isCorrect = isDailyAnswerCorrect({
    expected: knowledge.answer,
    candidate: parsed.data.answer
  });
  const grade: 0 | 2 = isCorrect ? 2 : 0;

  const next = computeSpacedRepetition({
    repetitionLevel: knowledge.repetitionLevel,
    successRate: knowledge.successRate,
    grade
  });

  await Promise.all([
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
        grade,
        repetitionGain: next.intervalDays
      }
    }),
    upsertStreakEntry(userId, isCorrect ? 3 : 1)
  ]);

  const granted = await grantBadgesIfEligible(userId);

  return NextResponse.json({
    isCorrect,
    expectedAnswer: knowledge.answer,
    grantedBadges: granted
  });
}
