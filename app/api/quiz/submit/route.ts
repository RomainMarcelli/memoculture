import { NextResponse } from "next/server";
import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";
import { resolveReviewGrade } from "@/domain/services/review-grade";
import { computeQuizScore } from "@/domain/services/score";
import { quizSubmitSchema } from "@/features/quiz/schemas";
import { saveAnswerHistoryBatch } from "@/lib/answer-history";
import { grantBadgesIfEligible, upsertStreakEntry } from "@/lib/gamification";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsed = quizSubmitSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const session = await prisma.quizSession.findFirst({
    where: { id: parsed.data.sessionId, userId }
  });
  if (!session) {
    return NextResponse.json({ message: "Session introuvable" }, { status: 404 });
  }

  const uniqueKnowledgeIds = Array.from(new Set(parsed.data.answers.map((item) => item.knowledgeId)));
  const knowledgeItems = await prisma.knowledge.findMany({
    where: {
      id: { in: uniqueKnowledgeIds },
      userId
    },
    select: {
      id: true,
      answer: true,
      repetitionLevel: true,
      successRate: true
    }
  });
  const knowledgeById = new Map(knowledgeItems.map((item) => [item.id, item]));
  if (knowledgeItems.length !== uniqueKnowledgeIds.length) {
    return NextResponse.json({ message: "Certaines questions ne sont pas accessibles" }, { status: 400 });
  }

  const evaluation = computeQuizScore(parsed.data.answers.map((item) => item.success));

  await prisma.$transaction([
    prisma.quizSession.update({
      where: { id: session.id },
      data: {
        score: evaluation.successes,
        total: evaluation.total,
        ratio: evaluation.ratio
      }
    }),
    prisma.quizAnswer.createMany({
      data: parsed.data.answers.map((answer) => ({
        sessionId: session.id,
        knowledgeId: answer.knowledgeId,
        success: answer.success
      }))
    })
  ]);

  await Promise.all(
    parsed.data.answers.map(async (answer) => {
      const knowledge = knowledgeById.get(answer.knowledgeId);
      if (!knowledge) return;

      const grade = resolveReviewGrade({
        success: answer.success,
        confidence: answer.confidence,
        outcome: answer.outcome
      });
      const next = computeSpacedRepetition({
        repetitionLevel: knowledge.repetitionLevel,
        successRate: knowledge.successRate,
        grade
      });

      await prisma.knowledge.update({
        where: { id: knowledge.id },
        data: {
          repetitionLevel: next.repetitionLevel,
          successRate: next.successRate,
          nextReviewDate: next.nextReviewDate
        }
      });
    })
  );

  await saveAnswerHistoryBatch(
    parsed.data.answers.map((answer) => {
      const expectedAnswer = knowledgeById.get(answer.knowledgeId)?.answer ?? answer.expectedAnswer ?? "";
      return {
        userId,
        knowledgeId: answer.knowledgeId,
        mode: "QUIZ" as const,
        candidateAnswer: answer.candidateAnswer ?? null,
        expectedAnswer,
        outcome: answer.outcome ?? (answer.success ? "correct" : "incorrect"),
        confidence: answer.confidence ?? "MEDIUM"
      };
    })
  );

  await upsertStreakEntry(userId, 2);
  const granted = await grantBadgesIfEligible(userId);

  return NextResponse.json({
    score: evaluation.successes,
    total: evaluation.total,
    ratio: evaluation.ratio,
    grantedBadges: granted
  });
}
