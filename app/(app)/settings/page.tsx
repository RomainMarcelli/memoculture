import { PageHeader } from "@/components/layout/page-header";
import { AdminUserManagementCard } from "@/features/settings/components/admin-user-management-card";
import { NotificationSettingsCard } from "@/features/settings/components/notification-settings-card";
import { ProfileSettingsCard } from "@/features/settings/components/profile-settings-card";
import { getAuthSession } from "@/lib/auth";
import { isAdminUser } from "@/lib/permissions";
import { isMissingColumnError } from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const userWithPreferences = await prisma.user
    .findUnique({
      where: { id: userId },
      select: {
        email: true,
        name: true,
        role: true,
        showKnowledgeDetails: true
      }
    })
    .catch((error) => {
      if (!isMissingColumnError(error, "showKnowledgeDetails")) {
        throw error;
      }
      return prisma.user.findUnique({
        where: { id: userId },
        select: {
          email: true,
          name: true,
          role: true
        }
      });
    });

  const user = userWithPreferences
    ? {
        ...userWithPreferences,
        showKnowledgeDetails:
          "showKnowledgeDetails" in userWithPreferences ? userWithPreferences.showKnowledgeDetails : false
      }
    : null;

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
      <NotificationSettingsCard />
      <AdminUserManagementCard visible={isAdmin} />
    </section>
  );
}
