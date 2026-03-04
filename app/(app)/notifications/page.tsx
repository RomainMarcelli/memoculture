import { PageHeader } from "@/components/layout/page-header";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { getAuthSession } from "@/lib/auth";
import { countUnreadInAppNotifications, listInAppNotifications } from "@/lib/notifications";

export default async function NotificationsPage() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  const [items, unreadCount] = await Promise.all([
    listInAppNotifications({ userId, limit: 40 }),
    countUnreadInAppNotifications(userId)
  ]);

  return (
    <section className="space-y-4">
      <PageHeader title="Notifications" subtitle="Rappels de revision et activite recente." />
      <NotificationList
        initialUnreadCount={unreadCount}
        initialItems={items.map((item) => ({
          id: item.id,
          title: item.title,
          message: item.message,
          readAt: item.readAt ? item.readAt.toISOString() : null,
          createdAt: item.createdAt.toISOString()
        }))}
      />
    </section>
  );
}
