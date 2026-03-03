import { endOfDay, startOfDay, subDays } from "date-fns";
import { NextResponse } from "next/server";
import { computeUserStreak } from "@/lib/gamification";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const [totalKnowledges, grouped, allRates, sessions, streak, heatmap] = await Promise.all([
    prisma.knowledge.count({ where: { userId } }),
    prisma.knowledge.groupBy({
      by: ["categoryId"],
      where: { userId },
      _avg: { successRate: true },
      _count: { _all: true }
    }),
    prisma.knowledge.findMany({
      where: { userId },
      select: { successRate: true, categoryId: true }
    }),
    prisma.quizSession.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true, ratio: true, score: true, total: true }
    }),
    computeUserStreak(userId),
    prisma.streakEntry.findMany({
      where: {
        userId,
        day: { gte: startOfDay(subDays(new Date(), 180)), lte: endOfDay(new Date()) }
      },
      orderBy: { day: "asc" }
    })
  ]);

  const categoryMap = new Map(
    grouped
      .filter((item) => item.categoryId)
      .map((item) => [item.categoryId as string, item._avg.successRate ?? 0])
  );
  let strongest = { categoryId: "", score: -1 };
  let weakest = { categoryId: "", score: 2 };

  for (const [categoryId, score] of categoryMap.entries()) {
    if (score > strongest.score) strongest = { categoryId, score };
    if (score < weakest.score) weakest = { categoryId, score };
  }

  const successGlobal =
    allRates.length === 0
      ? 0
      : Number((allRates.reduce((sum, item) => sum + item.successRate, 0) / allRates.length).toFixed(3));

  const badges = await prisma.userBadge.findMany({
    where: { userId },
    include: { badge: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({
    totalKnowledges,
    successGlobal,
    strongest,
    weakest,
    sessions,
    streak,
    heatmap,
    badges
  });
}
