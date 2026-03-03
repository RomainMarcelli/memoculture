import { format } from "date-fns";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ReviewPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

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
      <PageHeader title="Revision intelligente" subtitle="Questions dues aujourd'hui, triees automatiquement." />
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
