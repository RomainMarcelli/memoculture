import { PageHeader } from "@/components/layout/page-header";
import { QuizWorkflow } from "@/features/quiz/components/quiz-workflow";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams?: {
    preset?: string;
    total?: string;
    duration?: string;
  };
};

export default async function QuizPage({ searchParams }: Props) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });

  const preset = searchParams?.preset ?? "";
  const parsedTotal = Number(searchParams?.total ?? "20");
  const parsedDuration = Number(searchParams?.duration ?? "900");
  const initialSetup =
    preset === "coach_mix_80_20"
      ? {
          mixMode: true,
          total: Number.isFinite(parsedTotal) ? parsedTotal : 20,
          durationSeconds: Number.isFinite(parsedDuration) ? parsedDuration : 900
        }
      : preset === "exam"
        ? {
            examMode: true,
            total: Number.isFinite(parsedTotal) ? parsedTotal : 20,
            durationSeconds: Number.isFinite(parsedDuration) ? parsedDuration : 900
          }
        : undefined;

  return (
    <section className="space-y-4">
      <PageHeader title="Quiz personnalise" subtitle="Choisissez vos parametres puis entrainez-vous." />
      <QuizWorkflow categories={categories} initialSetup={initialSetup} />
    </section>
  );
}
