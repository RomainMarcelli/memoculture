"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Brain,
  Bell,
  CalendarDays,
  ChartNoAxesCombined,
  Compass,
  Database,
  Ellipsis,
  Home,
  PlusCircle,
  RefreshCcw,
  Settings2,
  TrendingUp
} from "lucide-react";
import { canCreateQuestions, type AppRole } from "@/lib/permissions";
import { isNavItemActive } from "@/lib/navigation";
import { cn } from "@/utils/cn";

type MobileNavProps = {
  role: AppRole;
  email?: string | null;
};

type NavItem = {
  href: Route;
  label: string;
  icon: LucideIcon;
};

const baseItems = [
  { href: "/dashboard", label: "Accueil", icon: Home },
  { href: "/knowledge", label: "Savoir", icon: BookOpen },
  { href: "/explore", label: "Explorer", icon: Compass },
  { href: "/quiz", label: "Session", icon: Brain },
  { href: "/daily", label: "Jour", icon: CalendarDays },
  { href: "/review", label: "Revision", icon: RefreshCcw },
  { href: "/notifications", label: "Notif", icon: Bell },
  { href: "/weekly", label: "Hebdo", icon: TrendingUp },
  { href: "/stats", label: "Stats", icon: ChartNoAxesCombined },
  { href: "/data", label: "Donnees", icon: Database },
  { href: "/settings", label: "Compte", icon: Settings2 }
] as const satisfies ReadonlyArray<NavItem>;

const MAX_FOOTER_ITEMS = 5;

export function MobileNav({ role, email }: MobileNavProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const items: NavItem[] = canCreateQuestions(role, email)
    ? [...baseItems.slice(0, 2), { href: "/knowledge/new", label: "Ajouter", icon: PlusCircle }, ...baseItems.slice(2)]
    : [...baseItems];

  const { primaryItems, overflowItems } = useMemo(() => {
    if (items.length <= MAX_FOOTER_ITEMS) {
      return { primaryItems: items, overflowItems: [] as NavItem[] };
    }

    const visibleSlots = MAX_FOOTER_ITEMS - 1;
    return {
      primaryItems: items.slice(0, visibleSlots),
      overflowItems: items.slice(visibleSlots)
    };
  }, [items]);

  const overflowActive = overflowItems.some((item) => isNavItemActive(pathname, item.href));

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 px-2 pt-2 backdrop-blur lg:hidden">
      {overflowItems.length > 0 && moreOpen ? (
        <div className="mx-auto mb-2 max-w-xl rounded-xl border border-slate-700 bg-slate-900/95 p-2">
          <ul className="grid grid-cols-2 gap-1">
            {overflowItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-xs transition",
                      active ? "bg-slate-800 text-primary" : "text-slate-300 hover:bg-slate-800 hover:text-slate-100"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <ul className="mx-auto flex max-w-xl items-center justify-between gap-1">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={cn(
                  "flex flex-col items-center justify-center rounded-lg px-2 py-2 text-[11px] transition",
                  active ? "bg-slate-800 text-primary" : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                )}
              >
                <Icon className="mb-1 h-4 w-4" />
                {item.label}
              </Link>
            </li>
          );
        })}

        {overflowItems.length > 0 ? (
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen((current) => !current)}
              className={cn(
                "flex w-full flex-col items-center justify-center rounded-lg px-2 py-2 text-[11px] transition",
                moreOpen || overflowActive
                  ? "bg-slate-800 text-primary"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
              )}
            >
              <Ellipsis className="mb-1 h-4 w-4" />
              Plus
            </button>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
