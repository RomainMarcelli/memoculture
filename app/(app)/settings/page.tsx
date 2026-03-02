import { PageHeader } from "@/components/layout/page-header";
import { ImportExportCard } from "@/features/settings/components/import-export-card";

export default function SettingsPage() {
  return (
    <section className="space-y-4">
      <PageHeader title="Paramètres" subtitle="Sauvegarde et portabilité de vos données" />
      <ImportExportCard />
    </section>
  );
}
