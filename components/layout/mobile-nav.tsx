"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Brain, ChartNoAxesCombined, Home, PlusCircle, Target } from "lucide-react";
import { cn } from "@/utils/cn";

const items = [
  { href: "/dashboard", label: "Accueil", icon: Home },
  { href: "/knowledge", label: "Savoir", icon: BookOpen },
  { href: "/knowledge/new", label: "Ajouter", icon: PlusCircle },
  { href: "/daily", label: "Daily", icon: Target },
  { href: "/stats", label: "Stats", icon: ChartNoAxesCombined },
  { href: "/review", label: "Révision", icon: Brain }
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 px-2 pt-2 backdrop-blur">
      <ul className="mx-auto flex max-w-xl items-center justify-between gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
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
