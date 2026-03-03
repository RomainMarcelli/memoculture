import { NextResponse } from "next/server";
import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";
import { dailyGradeSchema } from "@/features/daily/schemas";
import { grantBadgesIfEligible, upsertStreakEntry } from "@/lib/gamification";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

function normalizeForCompare(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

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

  const expected = normalizeForCompare(knowledge.answer);
  const userAnswer = normalizeForCompare(parsed.data.answer);
  const isCorrect = userAnswer.length > 0 && userAnswer === expected;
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
