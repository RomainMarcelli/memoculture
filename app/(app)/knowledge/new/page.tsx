import { PageHeader } from "@/components/layout/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { KnowledgeForm } from "@/features/knowledge/components/knowledge-form";
import { getAuthSession } from "@/lib/auth";
import { canCreateQuestions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function NewKnowledgePage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const canCreate = canCreateQuestions(session.user.role, session.user.email);
  if (!canCreate) {
    return (
      <section className="space-y-4">
        <PageHeader title="Ajouter une question" subtitle="Acces reserve aux comptes createurs et administrateurs." />
        <Card className="p-6">
          <CardTitle className="text-base">Autorisation requise</CardTitle>
          <CardDescription className="mt-2">
            Votre role actuel ne permet pas de creer des questions. Contactez un administrateur.
          </CardDescription>
        </Card>
      </section>
    );
  }

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });

  return (
    <section className="space-y-4">
      <PageHeader title="Ajouter une question" subtitle="Creation rapide avec options avancees repliables." />
      <KnowledgeForm categories={categories} />
    </section>
  );
}
