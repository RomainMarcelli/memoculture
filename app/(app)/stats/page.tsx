import { PageHeader } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { ProgressChart } from "@/features/stats/components/progress-chart";
import { StreakHeatmap } from "@/features/stats/components/heatmap";
import { computeUserStreak } from "@/lib/gamification";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function StatsPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const [total, grouped, sessions, entries, badges, streak] = await Promise.all([
    prisma.knowledge.count({ where: { userId } }),
    prisma.knowledge.groupBy({
      by: ["categoryId"],
      where: { userId },
      _avg: { successRate: true }
    }),
    prisma.quizSession.findMany({
      where: { userId },
      select: { createdAt: true, ratio: true, score: true, total: true },
      orderBy: { createdAt: "asc" }
    }),
    prisma.streakEntry.findMany({
      where: { userId },
      select: { day: true, points: true },
      orderBy: { day: "asc" }
    }),
    prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { createdAt: "desc" }
    }),
    computeUserStreak(userId)
  ]);

  const categoryRates = await prisma.category.findMany({
    select: { id: true, name: true }
  });
  const rateByCategory = new Map(
    grouped
      .filter((item) => item.categoryId)
      .map((item) => [item.categoryId as string, item._avg.successRate ?? 0])
  );
  const enriched = categoryRates
    .map((category) => ({ name: category.name, rate: rateByCategory.get(category.id) ?? 0 }))
    .filter((item) => item.rate > 0);
  const strongest = enriched.sort((a, b) => b.rate - a.rate)[0];
  const weakest = enriched.sort((a, b) => a.rate - b.rate)[0];
  const global =
    enriched.length === 0 ? 0 : Math.round((enriched.reduce((sum, item) => sum + item.rate, 0) / enriched.length) * 100);

  return (
    <section className="space-y-4">
      <PageHeader title="Statistiques" subtitle="Pilotage complet de votre progression" />

      <div className="grid grid-cols-2 gap-3">
        <Card className="space-y-1 p-4">
          <CardDescription>Total infos</CardDescription>
          <CardTitle className="text-2xl">{total}</CardTitle>
        </Card>
        <Card className="space-y-1 p-4">
          <CardDescription>Taux global</CardDescription>
          <CardTitle className="text-2xl">{global}%</CardTitle>
        </Card>
      </div>

      <Card className="space-y-2 p-4">
        <CardDescription>Catégorie la plus forte</CardDescription>
        <CardTitle>{strongest ? `${strongest.name} (${Math.round(strongest.rate * 100)}%)` : "-"}</CardTitle>
        <CardDescription>Catégorie la plus faible</CardDescription>
        <CardTitle>{weakest ? `${weakest.name} (${Math.round(weakest.rate * 100)}%)` : "-"}</CardTitle>
      </Card>

      <Card className="space-y-3 p-4">
        <CardTitle className="text-base">Évolution des quiz</CardTitle>
        <ProgressChart sessions={sessions.map((session) => ({ ...session, createdAt: session.createdAt.toISOString() }))} />
      </Card>

      <Card className="space-y-3 p-4">
        <CardTitle className="text-base">Heatmap activité (streak: {streak})</CardTitle>
        <StreakHeatmap entries={entries.map((entry) => ({ ...entry, day: entry.day.toISOString() }))} />
      </Card>

      <Card className="space-y-3 p-4">
        <CardTitle className="text-base">Badges</CardTitle>
        {badges.length === 0 ? (
          <CardDescription>Aucun badge débloqué pour le moment.</CardDescription>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {badges.map((badge) => (
              <div key={badge.id} className="rounded-lg border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-sm font-medium">{badge.badge.name}</p>
                <p className="text-xs text-slate-400">{badge.badge.description}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
