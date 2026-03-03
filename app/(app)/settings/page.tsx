import { PageHeader } from "@/components/layout/page-header";
import { AdminUserManagementCard } from "@/features/settings/components/admin-user-management-card";
import { ProfileSettingsCard } from "@/features/settings/components/profile-settings-card";
import { getAuthSession } from "@/lib/auth";
import { isAdminUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      name: true,
      role: true,
      showKnowledgeDetails: true
    }
  });

  if (!user) return null;

  const isAdmin = isAdminUser(user.role, user.email);

  return (
    <section className="space-y-4">
      <PageHeader title="Compte et administration" subtitle="Profil, preferences d'affichage et gestion des utilisateurs." />
      <ProfileSettingsCard
        initialEmail={user.email}
        initialName={user.name ?? ""}
        initialRole={user.role}
        initialShowDetails={user.showKnowledgeDetails}
      />
      <AdminUserManagementCard visible={isAdmin} />
    </section>
  );
}
