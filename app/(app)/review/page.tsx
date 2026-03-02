import { format } from "date-fns";
import { fr } from "date-fns/locale";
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
      nextReviewDate: {
        lte: new Date()
      }
    },
    include: { category: true },
    orderBy: [{ nextReviewDate: "asc" }, { successRate: "asc" }]
  });

  return (
    <section className="space-y-4">
      <PageHeader
        title="Révision intelligente"
        subtitle="Connaissances à réviser maintenant (nextReviewDate <= aujourd’hui)"
      />
      {items.length === 0 ? (
        <Card className="p-5">
          <CardDescription>Aucune carte à réviser pour le moment. Continuez le Daily pour garder le rythme.</CardDescription>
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
              <Badge>{item.category.name}</Badge>
              <Badge>Niveau {item.difficulty}</Badge>
              <Badge>Prochaine: {format(item.nextReviewDate, "dd MMM yyyy", { locale: fr })}</Badge>
            </div>
          </Card>
        ))
      )}
    </section>
  );
}
