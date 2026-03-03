import { PageHeader } from "@/components/layout/page-header";
import { DailyWorkspace } from "@/features/daily/components/daily-workspace";

export default function DailyPage() {
  return (
    <section className="space-y-4">
      <PageHeader title="Question du jour" subtitle="Une question aleatoire par jour, avec validation de votre reponse." />
      <DailyWorkspace />
    </section>
  );
}
