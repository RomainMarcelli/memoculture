import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { computeUserStreak } from "@/lib/gamification";
import { getAuthSession } from "@/lib/auth";
import { getLearningCoachSnapshot } from "@/lib/learning-insights";
import { prisma } from "@/lib/prisma";

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function WeeklyProgressPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  const [dailyAnswers, quizAnswers, streak, learning] = await Promise.all([
    prisma.dailyAnswer.findMany({
      where: { userId, answeredAt: { gte: weekStart } },
      select: { answeredAt: true }
    }),
    prisma.quizAnswer.findMany({
      where: { createdAt: { gte: weekStart }, session: { userId } },
      select: { createdAt: true }
    }),
    computeUserStreak(userId),
    getLearningCoachSnapshot(userId)
  ]);

  const targetPerDay = learning.smartGoal.answersTarget;

  const counts = new Map<string, number>();
  for (const answer of dailyAnswers) {
    const key = dayKey(answer.answeredAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const answer of quizAnswers) {
    const key = dayKey(answer.createdAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const days = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const key = dayKey(date);
    const value = counts.get(key) ?? 0;
    return {
      key,
      label: date.toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" }),
      value,
      reached: value >= targetPerDay
    };
  });

  const reachedDays = days.filter((day) => day.reached).length;
  const totalAnswers = days.reduce((sum, day) => sum + day.value, 0);

  return (
    <section className="space-y-4">
      <PageHeader title="Progression hebdo" subtitle="Objectifs simples pour garder un rythme de revision regulier." />

      <div className="grid grid-cols-2 gap-3">
        <Card className="space-y-1 p-4">
          <CardDescription>Objectif quotidien</CardDescription>
          <CardTitle className="text-2xl">{targetPerDay} reponses</CardTitle>
        </Card>
        <Card className="space-y-1 p-4">
          <CardDescription>Streak actuel</CardDescription>
          <CardTitle className="text-2xl">{streak} jours</CardTitle>
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <CardTitle className="text-sm">Objectif journalier intelligent</CardTitle>
        <CardDescription>
          {learning.smartGoal.answersTarget} reponses (dues: {learning.smartGoal.dueReviewsTarget}, nouvelles:{" "}
          {learning.smartGoal.newCardsTarget}).
        </CardDescription>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge>Progression du jour: {learning.todayProgress.answersDone}</Badge>
          <Badge>Nouvelles cartes creees: {learning.todayProgress.newCardsDone}</Badge>
          <Badge>Rappel conseille: {learning.reminder.label}</Badge>
          <Badge>Confiance rappel: {learning.reminder.confidence}</Badge>
        </div>
      </Card>

      <Card className="space-y-3 p-4">
        <CardDescription>
          Cette semaine: <span className="font-medium text-slate-100">{totalAnswers} reponses</span> -{" "}
          <span className="font-medium text-slate-100">{reachedDays}/7</span> jours avec objectif atteint.
        </CardDescription>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {days.map((day) => (
            <div
              key={day.key}
              className={`rounded-xl border p-3 ${
                day.reached ? "border-green-500/40 bg-green-500/10" : "border-slate-700 bg-slate-900/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{day.label}</p>
                <Badge>{day.value}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-400">{day.reached ? "Objectif atteint" : "Objectif non atteint"}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm">Coach de revision hebdo</CardTitle>
            <CardDescription>Planning automatique + lancement en 1 clic.</CardDescription>
          </div>
          <a
            href={`/quiz?preset=${learning.coachQuickStart.preset}&total=${learning.coachQuickStart.total}&duration=${learning.coachQuickStart.durationSeconds}`}
          >
            <Button>Appliquer en 1 clic</Button>
          </a>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {learning.recoveryPlan.map((session) => (
            <div key={session.dayOffset} className="rounded-xl border border-slate-700 bg-slate-900/60 p-3 text-sm">
              <p className="font-medium">Jour {session.dayOffset + 1}</p>
              <p className="text-slate-300">Focus: {session.focusCategory}</p>
              <p className="text-slate-400">
                {session.dueReviews} revisions dues + {session.newCards} nouvelles
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-3 p-4">
        <CardTitle className="text-sm">Detection des trous de connaissance</CardTitle>
        {learning.knowledgeGaps.length === 0 ? (
          <CardDescription>Aucun trou prioritaire detecte sur vos categories.</CardDescription>
        ) : (
          <div className="space-y-2">
            {learning.knowledgeGaps.slice(0, 5).map((gap) => (
              <div key={gap.id} className="rounded-xl border border-slate-700 bg-slate-900/60 p-3 text-sm">
                <p className="font-medium">{gap.name}</p>
                <p className="text-slate-400">
                  Score faible {Math.round(gap.successRate * 100)}% - Retard {Math.round(gap.dueRatio * 100)}%
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="space-y-3 p-4">
        <CardTitle className="text-sm">Parcours thematique progressif</CardTitle>
        {!learning.thematicTrack ? (
          <CardDescription>Aucun theme disponible pour un parcours progressif.</CardDescription>
        ) : (
          <>
            <CardDescription>
              Theme: <span className="font-medium text-slate-100">{learning.thematicTrack.categoryName}</span> - Niveau actuel{" "}
              {learning.thematicTrack.currentLevel}/5
            </CardDescription>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {learning.thematicTrack.levels.map((level) => (
                <div key={level.level} className="rounded-xl border border-slate-700 bg-slate-900/60 p-3 text-sm">
                  <p className="font-medium">Niveau {level.level}</p>
                  <p className="text-slate-400">
                    {level.mastered}/{level.required} cartes maitrisees
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    <Badge>{level.completed ? "Valide" : "En cours"}</Badge>
                    <Badge>{level.unlocked ? "Debloque" : "Verrouille"}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </section>
  );
}

