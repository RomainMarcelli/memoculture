import { prisma } from "@/lib/prisma";
import { badgesToGrant, type BadgeCode } from "@/domain/services/badges";
import { computeStreak } from "@/domain/services/streak";

export async function upsertStreakEntry(userId: string, points = 1) {
  const now = new Date();
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  await prisma.streakEntry.upsert({
    where: {
      userId_day: { userId, day }
    },
    update: {
      points: { increment: points }
    },
    create: {
      userId,
      day,
      points
    }
  });
}

export async function computeUserStreak(userId: string) {
  const entries = await prisma.streakEntry.findMany({
    where: { userId },
    orderBy: { day: "desc" },
    take: 365
  });
  return computeStreak(entries.map((entry) => entry.day));
}

export async function grantBadgesIfEligible(userId: string) {
  const [totalKnowledges, streak, reviewedOnce, existing] = await Promise.all([
    prisma.knowledge.count({ where: { userId } }),
    computeUserStreak(userId),
    prisma.dailyAnswer.count({ where: { userId } }).then((count) => count > 0),
    prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true }
    })
  ]);

  const existingCodes = existing.map((item) => item.badge.code as BadgeCode);
  const toGrant = badgesToGrant({
    totalKnowledges,
    streak,
    hasReviewedOnce: reviewedOnce,
    existingCodes
  });

  if (toGrant.length === 0) return [];

  const badges = await prisma.badge.findMany({
    where: { code: { in: toGrant } }
  });

  for (const badge of badges) {
    await prisma.userBadge.upsert({
      where: { userId_badgeId: { userId, badgeId: badge.id } },
      update: {},
      create: { userId, badgeId: badge.id }
    });
  }

  return toGrant;
}
