"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { BookOpen, Brain, Compass, Home, PlusCircle, Target } from "lucide-react";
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
  { href: "/daily", label: "Jour", icon: Target }
] as const satisfies ReadonlyArray<NavItem>;

export function MobileNav({ role, email }: MobileNavProps) {
  const pathname = usePathname();
  const items: NavItem[] = canCreateQuestions(role, email)
    ? [...baseItems.slice(0, 2), { href: "/knowledge/new", label: "Ajouter", icon: PlusCircle }, ...baseItems.slice(2)]
    : [...baseItems];

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 px-2 pt-2 backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-xl items-center justify-between gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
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
      </ul>
    </nav>
  );
}
