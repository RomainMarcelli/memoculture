import { PageHeader } from "@/components/layout/page-header";
import { KnowledgeForm } from "@/features/knowledge/components/knowledge-form";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NewKnowledgePage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });

  return (
    <section className="space-y-4">
      <PageHeader title="Ajouter une connaissance" subtitle="Construisez votre base de culture générale" />
      <KnowledgeForm categories={categories} />
    </section>
  );
}
