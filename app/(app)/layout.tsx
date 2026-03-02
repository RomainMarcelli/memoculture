import { redirect } from "next/navigation";
import { MobileNav } from "@/components/layout/mobile-nav";
import { getAuthSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getAuthSession();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-2xl px-4 pb-28 pt-4">
      {children}
      <MobileNav />
    </div>
  );
}
