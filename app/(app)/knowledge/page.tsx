import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { KnowledgeList } from "@/features/knowledge/components/knowledge-list";
import { getAuthSession } from "@/lib/auth";
import { canCreateQuestions, isAdminUser } from "@/lib/permissions";
import { isMissingColumnError } from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";

export default async function KnowledgePage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const [categories, user] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true }
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { showKnowledgeDetails: true }
    }).catch((error) => {
      if (isMissingColumnError(error, "showKnowledgeDetails")) {
        return null;
      }
      throw error;
    })
  ]);

  const isAdmin = isAdminUser(session.user.role, session.user.email);
  const canCreate = canCreateQuestions(session.user.role, session.user.email);

  return (
    <section className="space-y-4">
      <PageHeader
        title="Savoir"
        subtitle="Bibliotheque de questions, optimisee pour une revision claire et rapide."
        right={canCreate ? (
          <Link href="/knowledge/new">
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Ajouter une question
            </Button>
          </Link>
        ) : null}
      />
      <KnowledgeList categories={categories} isAdmin={isAdmin} showDetailsByDefault={user?.showKnowledgeDetails ?? false} />
    </section>
  );
}
