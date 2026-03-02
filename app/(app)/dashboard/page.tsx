import Link from "next/link";
import { BookOpen, Brain, PlusCircle, Settings2, Target } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { SignoutButton } from "@/features/auth/components/signout-button";
import { computeUserStreak } from "@/lib/gamification";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const [total, due, streak, avgRate] = await Promise.all([
    prisma.knowledge.count({ where: { userId } }),
    prisma.knowledge.count({ where: { userId, nextReviewDate: { lte: new Date() } } }),
    computeUserStreak(userId),
    prisma.knowledge.aggregate({ where: { userId }, _avg: { successRate: true } })
  ]);

  return (
    <section className="space-y-4">
      <PageHeader
        title={`Bonjour ${session.user.name ?? "MemoLearner"}`}
        subtitle="Votre cockpit de culture générale"
        right={<SignoutButton />}
      />

      <Card className="space-y-3 bg-gradient-to-br from-primary/20 via-slate-900/70 to-accent/10 p-5">
        <CardTitle>Streak actuel</CardTitle>
        <div className="flex items-end gap-2">
          <p className="text-4xl font-bold text-accent">{streak}</p>
          <p className="pb-1 text-sm text-slate-300">jour(s)</p>
        </div>
        <Badge>Réussite globale {Math.round((avgRate._avg.successRate ?? 0) * 100)}%</Badge>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card className="space-y-1">
          <CardDescription>Total infos</CardDescription>
          <CardTitle className="text-2xl">{total}</CardTitle>
        </Card>
        <Card className="space-y-1">
          <CardDescription>À réviser</CardDescription>
          <CardTitle className="text-2xl">{due}</CardTitle>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/daily">
          <Card className="space-y-2 p-4">
            <Target className="h-5 w-5 text-primary" />
            <CardTitle className="text-sm">Daily Question</CardTitle>
          </Card>
        </Link>
        <Link href="/review">
          <Card className="space-y-2 p-4">
            <Brain className="h-5 w-5 text-accent" />
            <CardTitle className="text-sm">Révision intelligente</CardTitle>
          </Card>
        </Link>
        <Link href="/knowledge">
          <Card className="space-y-2 p-4">
            <BookOpen className="h-5 w-5 text-primary" />
            <CardTitle className="text-sm">Toutes mes connaissances</CardTitle>
          </Card>
        </Link>
        <Link href="/knowledge/new">
          <Card className="space-y-2 p-4">
            <PlusCircle className="h-5 w-5 text-accent" />
            <CardTitle className="text-sm">Ajouter une info</CardTitle>
          </Card>
        </Link>
        <Link href="/settings">
          <Card className="space-y-2 p-4">
            <Settings2 className="h-5 w-5 text-primary" />
            <CardTitle className="text-sm">Import / Export</CardTitle>
          </Card>
        </Link>
      </div>

      <Link href="/quiz">
        <Button className="w-full" size="lg">
          Lancer un quiz personnalisé
        </Button>
      </Link>
    </section>
  );
}
