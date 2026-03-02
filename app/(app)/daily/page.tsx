import { PageHeader } from "@/components/layout/page-header";
import { Card, CardDescription } from "@/components/ui/card";
import { DailyCard } from "@/features/daily/components/daily-card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DailyPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const item = await prisma.knowledge.findFirst({
    where: { userId },
    include: { category: true },
    orderBy: [{ successRate: "asc" }, { nextReviewDate: "asc" }, { createdAt: "asc" }]
  });

  return (
    <section className="space-y-4">
      <PageHeader title="Daily Question" subtitle="1 question prioritaire chaque jour" />
      {!item ? (
        <Card className="p-5">
          <CardDescription>Ajoutez d’abord des connaissances pour débloquer le mode Daily.</CardDescription>
        </Card>
      ) : (
        <DailyCard
          item={{
            id: item.id,
            title: item.title,
            content: item.content,
            answer: item.answer,
            category: { name: item.category.name },
            difficulty: item.difficulty
          }}
        />
      )}
    </section>
  );
}
