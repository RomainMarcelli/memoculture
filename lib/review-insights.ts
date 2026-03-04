import { summarizeErrorTypes } from "@/domain/services/error-analysis";
import { listUserAnswerHistory } from "@/lib/answer-history";
import { prisma } from "@/lib/prisma";

export async function listRecentFailedKnowledge(userId: string) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 14);

  const [dailyFails, quizFails] = await Promise.all([
    prisma.dailyAnswer.findMany({
      where: {
        userId,
        grade: 0,
        answeredAt: { gte: cutoff }
      },
      include: { knowledge: { include: { category: true } } },
      orderBy: { answeredAt: "desc" },
      take: 200
    }),
    prisma.quizAnswer.findMany({
      where: {
        success: false,
        createdAt: { gte: cutoff },
        session: { userId }
      },
      include: { knowledge: { include: { category: true } } },
      orderBy: { createdAt: "desc" },
      take: 200
    })
  ]);

  const byKnowledge = new Map<
    string,
    {
      knowledge: (typeof dailyFails)[number]["knowledge"];
      lastFailedAt: Date;
      failCount: number;
    }
  >();

  for (const fail of dailyFails) {
    const existing = byKnowledge.get(fail.knowledgeId);
    if (!existing) {
      byKnowledge.set(fail.knowledgeId, { knowledge: fail.knowledge, lastFailedAt: fail.answeredAt, failCount: 1 });
    } else {
      existing.failCount += 1;
      if (fail.answeredAt > existing.lastFailedAt) existing.lastFailedAt = fail.answeredAt;
    }
  }

  for (const fail of quizFails) {
    const existing = byKnowledge.get(fail.knowledgeId);
    if (!existing) {
      byKnowledge.set(fail.knowledgeId, { knowledge: fail.knowledge, lastFailedAt: fail.createdAt, failCount: 1 });
    } else {
      existing.failCount += 1;
      if (fail.createdAt > existing.lastFailedAt) existing.lastFailedAt = fail.createdAt;
    }
  }

  return Array.from(byKnowledge.values())
    .sort((a, b) => b.lastFailedAt.getTime() - a.lastFailedAt.getTime())
    .map((item) => ({
      ...item.knowledge,
      lastFailedAt: item.lastFailedAt,
      failCount: item.failCount
    }));
}

export async function getErrorAnalysisSummary(userId: string) {
  const entries = await listUserAnswerHistory({
    userId,
    sinceDays: 14,
    limit: 1000
  });

  const errorEntries = entries.filter((entry) => entry.outcome !== "correct");
  const summary = summarizeErrorTypes(
    errorEntries.map((entry) => ({
      candidateAnswer: entry.candidateAnswer,
      expectedAnswer: entry.expectedAnswer,
      outcome: entry.outcome
    }))
  );

  return {
    ...summary,
    windowDays: 14
  };
}
