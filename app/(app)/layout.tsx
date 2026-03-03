import { redirect } from "next/navigation";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ProfileMenu } from "@/components/layout/profile-menu";
import { getAuthSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 py-4 lg:px-6 lg:py-6">
      <div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-6">
        <DesktopSidebar role={session.user.role} email={session.user.email} />
        <div className="flex min-h-screen flex-col">
          <header className="glass mb-4 flex items-center justify-between gap-3 px-4 py-3 lg:px-5">
            <p className="text-sm text-slate-300">MemoCulture</p>
            <ProfileMenu name={session.user.name} email={session.user.email} />
          </header>
          <main className="pb-24 lg:pb-6">{children}</main>
        </div>
      </div>
      <MobileNav role={session.user.role} email={session.user.email} />
    </div>
  );
}
