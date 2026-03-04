import { NextResponse } from "next/server";
import { evaluateAnswer, normalizeAnswer } from "@/domain/services/answer-normalization";
import { resolveReviewGrade } from "@/domain/services/review-grade";
import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";
import { dailyGradeSchema } from "@/features/daily/schemas";
import { saveAnswerHistory } from "@/lib/answer-history";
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

  const now = new Date();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const existingAnswer = await prisma.dailyAnswer.findFirst({
    where: {
      userId,
      knowledgeId: knowledge.id,
      answeredAt: {
        gte: dayStart,
        lt: dayEnd
      }
    },
    orderBy: {
      answeredAt: "desc"
    }
  });

  const explanation =
    knowledge.content && normalizeAnswer(knowledge.content) !== normalizeAnswer(knowledge.title) ? knowledge.content : null;

  if (existingAnswer) {
    return NextResponse.json({
      isCorrect: existingAnswer.grade > 0,
      expectedAnswer: knowledge.answer,
      explanation,
      outcome: existingAnswer.grade > 0 ? "correct" : "incorrect",
      confidence: "MEDIUM",
      locked: true,
      alreadyAnswered: true
    });
  }

  const confidence = parsed.data.confidence ?? "MEDIUM";
  const normalizedCandidate = parsed.data.answer.trim();
  const evaluation = parsed.data.idk
    ? { outcome: "idk" as const, isCorrect: false, isAlmost: false }
    : evaluateAnswer({
        expected: knowledge.answer,
        candidate: normalizedCandidate
      });

  const isCorrect = evaluation.outcome === "correct" || evaluation.outcome === "almost";
  const grade = resolveReviewGrade({
    success: isCorrect,
    confidence,
    outcome: evaluation.outcome
  });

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

  await saveAnswerHistory({
    userId,
    knowledgeId: knowledge.id,
    mode: "DAILY",
    candidateAnswer: normalizedCandidate || null,
    expectedAnswer: knowledge.answer,
    outcome: evaluation.outcome,
    confidence
  });

  // Keep the validation response fast; badge grant can run in the background.
  void grantBadgesIfEligible(userId).catch(() => undefined);

  return NextResponse.json({
    isCorrect,
    expectedAnswer: knowledge.answer,
    explanation,
    outcome: evaluation.outcome,
    confidence,
    locked: true,
    alreadyAnswered: false
  });
}
