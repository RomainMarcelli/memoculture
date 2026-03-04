import Link from "next/link";
import type { ReactNode } from "react";
import type { Route } from "next";
import { BookOpen, Brain, Compass, PlusCircle, Target } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth";
import { computeUserStreak } from "@/lib/gamification";
import { getLearningCoachSnapshot } from "@/lib/learning-insights";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const [total, aReviser, streak, moyenne, learning] = await Promise.all([
    prisma.knowledge.count({ where: { userId } }),
    prisma.knowledge.count({ where: { userId, nextReviewDate: { lte: new Date() } } }),
    computeUserStreak(userId),
    prisma.knowledge.aggregate({ where: { userId }, _avg: { successRate: true } }),
    getLearningCoachSnapshot(userId)
  ]);

  return (
    <section className="space-y-5">
      <PageHeader
        title={`Bonjour ${session.user.name ?? "Apprenant"}`}
        subtitle="Tableau de bord de votre culture generale."
      />

      <Card className="space-y-4 bg-gradient-to-br from-primary/15 via-slate-900/70 to-accent/10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Vue rapide</CardTitle>
          <Badge>Streak {streak} jours</Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total" value={String(total)} />
          <StatCard label="A reviser" value={String(aReviser)} />
          <StatCard label="Moyenne" value={`${Math.round((moyenne._avg.successRate ?? 0) * 100)}%`} />
          <StatCard label="Etat du jour" value={aReviser > 0 ? "Actif" : "Calme"} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Card className="space-y-2 p-5">
          <CardTitle className="text-sm">Objectif journalier intelligent</CardTitle>
          <CardDescription>
            {learning.smartGoal.answersTarget} reponses ({learning.smartGoal.dueReviewsTarget} revisions dues +{" "}
            {learning.smartGoal.newCardsTarget} nouvelles cartes).
          </CardDescription>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge>Fait: {learning.todayProgress.answersDone}</Badge>
            <Badge>Nouvelles: {learning.todayProgress.newCardsDone}</Badge>
            <Badge>Calibrage: {learning.smartGoal.calibration}</Badge>
          </div>
        </Card>
        <Card className="space-y-2 p-5">
          <CardTitle className="text-sm">Rappel smart</CardTitle>
          <CardDescription>
            Heure ideale conseillee: <span className="font-medium text-slate-100">{learning.reminder.label}</span> (confiance{" "}
            {learning.reminder.confidence}).
          </CardDescription>
          <Link
            href={{
              pathname: "/quiz",
              query: {
                preset: learning.coachQuickStart.preset,
                total: String(learning.coachQuickStart.total),
                duration: String(learning.coachQuickStart.durationSeconds)
              }
            }}
          >
            <Button variant="secondary">Coach hebdo en 1 clic</Button>
          </Link>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <ActionCard href="/knowledge/new" title="Ajouter une question" icon={<PlusCircle className="h-5 w-5 text-accent" />} />
        <ActionCard href="/knowledge" title="Ouvrir le savoir" icon={<BookOpen className="h-5 w-5 text-primary" />} />
        <ActionCard href="/explore" title="Explorer des questions" icon={<Compass className="h-5 w-5 text-primary" />} />
        <ActionCard href="/daily" title="Question du jour" icon={<Target className="h-5 w-5 text-accent" />} />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Link href="/review">
          <Card className="space-y-2 p-5">
            <Brain className="h-5 w-5 text-accent" />
            <CardTitle className="text-sm">Revision intelligente</CardTitle>
            <CardDescription>Questions dues aujourd&apos;hui, triees automatiquement.</CardDescription>
          </Card>
        </Link>
        <Link href="/quiz">
          <Card className="space-y-2 p-5">
            <Brain className="h-5 w-5 text-primary" />
            <CardTitle className="text-sm">Quiz personnalise</CardTitle>
            <CardDescription>Selectionnez vos filtres et lancez une session.</CardDescription>
          </Card>
        </Link>
      </div>

      <Link href="/quiz" className="mt-2 inline-flex">
        <Button size="lg">Lancer une session de quiz</Button>
      </Link>
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

function ActionCard({ href, title, icon }: { href: Route; title: string; icon: ReactNode }) {
  return (
    <Link href={href}>
      <Card className="space-y-2 p-4">
        {icon}
        <CardTitle className="text-sm">{title}</CardTitle>
      </Card>
    </Link>
  );
}
