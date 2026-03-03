import { NextResponse } from "next/server";
import { computeQuizScore } from "@/domain/services/score";
import { quizSubmitSchema } from "@/features/quiz/schemas";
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

  await upsertStreakEntry(userId, 2);
  const granted = await grantBadgesIfEligible(userId);

  return NextResponse.json({
    score: evaluation.successes,
    total: evaluation.total,
    ratio: evaluation.ratio,
    grantedBadges: granted
  });
}
