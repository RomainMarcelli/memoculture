import { PageHeader } from "@/components/layout/page-header";
import { KnowledgeList } from "@/features/knowledge/components/knowledge-list";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function KnowledgePage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });

  return (
    <section className="space-y-4">
      <PageHeader title="Toutes mes connaissances" subtitle="Recherche full-text, filtres et tri dynamique" />
      <KnowledgeList categories={categories} />
    </section>
  );
}
