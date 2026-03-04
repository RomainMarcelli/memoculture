"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Bell, BookOpen, Brain, CalendarDays, ChartNoAxesCombined, Compass, Database, Home, PlusCircle, RefreshCcw, Settings2, TrendingUp } from "lucide-react";
import { canCreateQuestions, type AppRole } from "@/lib/permissions";
import { isNavItemActive } from "@/lib/navigation";
import { cn } from "@/utils/cn";

type DesktopSidebarProps = {
  role: AppRole;
  email?: string | null;
};

type NavLink = {
  href: Route;
  label: string;
  icon: LucideIcon;
};

const baseLinks = [
  { href: "/dashboard", label: "Accueil", icon: Home },
  { href: "/knowledge", label: "Savoir", icon: BookOpen },
  { href: "/explore", label: "Explorer", icon: Compass },
  { href: "/quiz", label: "Session de questions", icon: Brain },
  { href: "/daily", label: "Question du jour", icon: CalendarDays },
  { href: "/review", label: "Revision", icon: RefreshCcw },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/weekly", label: "Progression hebdo", icon: TrendingUp },
  { href: "/stats", label: "Statistiques", icon: ChartNoAxesCombined },
  { href: "/data", label: "Donnees", icon: Database },
  { href: "/settings", label: "Compte", icon: Settings2 }
] as const satisfies ReadonlyArray<NavLink>;

export function DesktopSidebar({ role, email }: DesktopSidebarProps) {
  const pathname = usePathname();
  const links: NavLink[] = canCreateQuestions(role, email)
    ? [...baseLinks.slice(0, 2), { href: "/knowledge/new", label: "Ajouter", icon: PlusCircle }, ...baseLinks.slice(2)]
    : [...baseLinks];

  return (
    <aside className="hidden lg:sticky lg:top-6 lg:block lg:h-[calc(100vh-3rem)]">
      <div className="glass flex h-full flex-col p-4">
        <div className="mb-6 px-2">
          <p className="text-xs uppercase tracking-[0.2em] text-primary">MemoCulture</p>
          <p className="mt-2 text-sm text-slate-400">Espace de revision</p>
        </div>
        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isNavItemActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
                  active
                    ? "bg-primary/20 text-slate-100 ring-1 ring-primary/40"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
