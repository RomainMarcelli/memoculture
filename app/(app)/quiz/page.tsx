import { PageHeader } from "@/components/layout/page-header";
import { QuizWorkflow } from "@/features/quiz/components/quiz-workflow";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function QuizPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });

  return (
    <section className="space-y-4">
      <PageHeader title="Quiz personnalise" subtitle="Choisissez vos parametres puis entrainez-vous." />
      <QuizWorkflow categories={categories} />
    </section>
  );
}
