import { notFound } from "next/navigation";
import { format } from "date-fns";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Props = {
  params: { id: string };
};

export default async function KnowledgeDetailPage({ params }: Props) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const item = await prisma.knowledge.findFirst({
    where: {
      id: params.id,
      userId
    },
    include: {
      category: true
    }
  });

  if (!item) notFound();

  return (
    <section className="space-y-4">
      <PageHeader title="Detail connaissance" subtitle="Vue complete de votre carte" />
      <Card className="space-y-4 p-6">
        <CardTitle className="text-lg leading-relaxed">{item.title}</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Badge>{item.category?.name ?? "Aucune categorie"}</Badge>
          {item.difficulty ? <Badge>Niveau {item.difficulty}</Badge> : null}
          <Badge>Cree le {format(item.createdAt, "dd/MM/yyyy")}</Badge>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-slate-400">Question</p>
          <CardDescription className="rounded-xl border border-slate-700 bg-slate-950/60 p-4 text-slate-100">
            {item.content}
          </CardDescription>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-slate-400">Reponse</p>
          <CardDescription className="rounded-xl border border-slate-700 bg-slate-950/60 p-4 text-slate-100">
            {item.answer}
          </CardDescription>
        </div>
        <Link href="/knowledge">
          <Button variant="secondary">Retour au savoir</Button>
        </Link>
      </Card>
    </section>
  );
}
