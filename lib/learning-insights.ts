import { normalizeAnswer } from "@/domain/services/answer-normalization";
import {
  buildSevenDayRecoveryPlan,
  computeProgressiveTrackLevels,
  computeSmartDailyGoal,
  detectKnowledgeGaps,
  suggestReminderHour
} from "@/domain/services/learning-optimizer";
import { listUserAnswerHistory } from "@/lib/answer-history";
import { prisma } from "@/lib/prisma";

function dayBounds(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export async function getLearningCoachSnapshot(userId: string) {
  const now = new Date();
  const { start: todayStart, end: todayEnd } = dayBounds(now);
  const recentStart = new Date(now);
  recentStart.setDate(recentStart.getDate() - 14);

  const [
    dueNowCount,
    answersTodayDaily,
    answersTodayQuiz,
    newCardsToday,
    recentDailyAnswers,
    recentQuizAnswers,
    categories,
    answerHistory
  ] = await Promise.all([
    prisma.knowledge.count({
      where: { userId, nextReviewDate: { lte: now } }
    }),
    prisma.dailyAnswer.count({
      where: {
        userId,
        answeredAt: { gte: todayStart, lt: todayEnd }
      }
    }),
    prisma.quizAnswer.count({
      where: {
        createdAt: { gte: todayStart, lt: todayEnd },
        session: { userId }
      }
    }),
    prisma.knowledge.count({
      where: {
        userId,
        createdAt: { gte: todayStart, lt: todayEnd }
      }
    }),
    prisma.dailyAnswer.findMany({
      where: { userId, answeredAt: { gte: recentStart } },
      select: { answeredAt: true }
    }),
    prisma.quizAnswer.findMany({
      where: { createdAt: { gte: recentStart }, session: { userId } },
      select: { createdAt: true }
    }),
    prisma.category.findMany({
      where: {
        knowledges: { some: { userId } }
      },
      select: {
        id: true,
        name: true,
        knowledges: {
          where: { userId },
          select: {
            id: true,
            difficulty: true,
            successRate: true,
            repetitionLevel: true,
            nextReviewDate: true
          }
        }
      }
    }),
    listUserAnswerHistory({ userId, sinceDays: 60, limit: 2000 })
  ]);

  const recentAverageAnswers = (recentDailyAnswers.length + recentQuizAnswers.length) / 14;
  const smartGoal = computeSmartDailyGoal({
    dueNowCount,
    recentAverageAnswers
  });

  const todayAnswersDone = answersTodayDaily + answersTodayQuiz;
  const todayProgress = {
    answersDone: todayAnswersDone,
    dueReviewsDone: Math.min(smartGoal.dueReviewsTarget, todayAnswersDone),
    newCardsDone: newCardsToday
  };

  const reminder = suggestReminderHour(
    answerHistory.map((entry) => ({
      answeredAt: entry.answeredAt,
      outcome: entry.outcome
    }))
  );

  const categoryStats = categories.map((category) => {
    const total = category.knowledges.length;
    const dueCount = category.knowledges.filter((item) => item.nextReviewDate <= now).length;
    const successRate =
      total > 0 ? category.knowledges.reduce((sum, item) => sum + item.successRate, 0) / total : 0;
    return {
      id: category.id,
      name: category.name,
      total,
      dueCount,
      successRate
    };
  });

  const knowledgeGaps = detectKnowledgeGaps(categoryStats);
  const recoveryPlan = buildSevenDayRecoveryPlan({
    gaps: knowledgeGaps,
    goal: smartGoal
  });

  const thematicCategory =
    categories.find((category) => normalizeAnswer(category.name).includes("histoire")) ?? categories[0] ?? null;
  const thematicTrack = thematicCategory
    ? {
        categoryName: thematicCategory.name,
        ...computeProgressiveTrackLevels(thematicCategory.knowledges)
      }
    : null;

  const firstSession = recoveryPlan[0];
  const coachQuickStart = {
    preset: "coach_mix_80_20",
    total: firstSession?.totalAnswers ?? smartGoal.answersTarget,
    durationSeconds: 15 * 60
  };

  return {
    smartGoal,
    todayProgress,
    reminder,
    knowledgeGaps,
    recoveryPlan,
    thematicTrack,
    coachQuickStart
  };
}
