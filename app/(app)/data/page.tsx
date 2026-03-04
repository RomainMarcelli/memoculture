import { PageHeader } from "@/components/layout/page-header";
import { ImportExportCard } from "@/features/settings/components/import-export-card";

export default function DataPage() {
  return (
    <section className="space-y-4">
      <PageHeader title="Donnees" subtitle="Import et export de vos questions au format JSON ou CSV." />
      <ImportExportCard />
    </section>
  );
}
