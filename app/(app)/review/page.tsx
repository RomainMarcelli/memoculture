import Link from "next/link";
import { format } from "date-fns";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth";
import { getErrorAnalysisSummary, listRecentFailedKnowledge } from "@/lib/review-insights";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams?: {
    mode?: string;
  };
};

export default async function ReviewPage({ searchParams }: Props) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const mode = searchParams?.mode === "errors" ? "errors" : "due";

  if (mode === "errors") {
    const [items, analysis] = await Promise.all([
      listRecentFailedKnowledge(userId),
      getErrorAnalysisSummary(userId)
    ]);

    return (
      <section className="space-y-4">
        <PageHeader title="Revision intelligente" subtitle="Questions dues ou erreurs recentes." />
        <div className="flex gap-2">
          <Link href="/review">
            <Button variant="secondary">Dues aujourd'hui</Button>
          </Link>
          <Link href="/review?mode=errors">
            <Button>Erreurs recentes</Button>
          </Link>
        </div>

        <Card className="space-y-3 p-4">
          <CardTitle className="text-sm">Analyse des erreurs ({analysis.windowDays} derniers jours)</CardTitle>
          <CardDescription>
            {analysis.total === 0
              ? "Aucune erreur recente detectee."
              : `Type dominant: ${analysis.dominant.replace("_", " ")}. Conseil: ${analysis.dominantTip}`}
          </CardDescription>
          {analysis.total > 0 ? (
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge>Orthographe: {analysis.counts.orthographe}</Badge>
              <Badge>Oubli partiel: {analysis.counts.oubli_partiel}</Badge>
              <Badge>Confusion notion: {analysis.counts.confusion_notion}</Badge>
              <Badge>Aucune reponse: {analysis.counts.aucune_reponse}</Badge>
            </div>
          ) : null}
        </Card>

        {items.length === 0 ? (
          <Card className="p-5">
            <CardDescription>Aucune erreur recente sur les 14 derniers jours.</CardDescription>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id} className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">{item.title}</CardTitle>
                <Badge>{item.failCount} erreur(s)</Badge>
              </div>
              <CardDescription className="line-clamp-2">{item.content}</CardDescription>
              <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                <Badge>{item.category?.name ?? "Aucune categorie"}</Badge>
                <Badge>Derniere erreur: {format(item.lastFailedAt, "dd/MM/yyyy HH:mm")}</Badge>
              </div>
            </Card>
          ))
        )}
      </section>
    );
  }

  const items = await prisma.knowledge.findMany({
    where: {
      userId,
      nextReviewDate: { lte: new Date() }
    },
    include: { category: true },
    orderBy: [{ nextReviewDate: "asc" }, { successRate: "asc" }]
  });

  return (
    <section className="space-y-4">
      <PageHeader title="Revision intelligente" subtitle="Questions dues ou erreurs recentes." />
      <div className="flex gap-2">
        <Link href="/review">
          <Button>Dues aujourd'hui</Button>
        </Link>
        <Link href="/review?mode=errors">
          <Button variant="secondary">Erreurs recentes</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card className="p-5">
          <CardDescription>Aucune carte a reviser pour le moment.</CardDescription>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id} className="space-y-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">{item.title}</CardTitle>
              <Badge>{Math.round(item.successRate * 100)}%</Badge>
            </div>
            <CardDescription className="line-clamp-2">{item.content}</CardDescription>
            <div className="flex flex-wrap gap-2 text-xs text-slate-400">
              <Badge>{item.category?.name ?? "Aucune categorie"}</Badge>
              {item.difficulty ? <Badge>Niveau {item.difficulty}</Badge> : null}
              <Badge>Prochaine: {format(item.nextReviewDate, "dd/MM/yyyy")}</Badge>
            </div>
          </Card>
        ))
      )}
    </section>
  );
}
