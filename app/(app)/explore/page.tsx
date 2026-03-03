import { PageHeader } from "@/components/layout/page-header";
import { ExploreBoard } from "@/features/explore/components/explore-board";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ExplorePage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });

  return (
    <section className="space-y-4">
      <PageHeader
        title="Explorer des questions"
        subtitle="Importez des questions externes puis enregistrez-les dans votre base."
      />
      <ExploreBoard categories={categories} />
    </section>
  );
}
