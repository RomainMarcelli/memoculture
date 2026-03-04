"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, UserCircle2 } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

type ProfileMenuProps = {
  name?: string | null;
  email?: string | null;
};

export function ProfileMenu({ name, email }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
        onClick={() => setOpen((current) => !current)}
      >
        <UserCircle2 className="h-4 w-4" />
        <span className="hidden md:inline">{name || "Profil"}</span>
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-700 bg-slate-950/95 p-3 shadow-xl">
          <p className="text-sm font-medium text-slate-100">{name || "Utilisateur"}</p>
          <p className="mt-1 truncate text-xs text-slate-400">{email}</p>
          <div className="mt-3 border-t border-slate-800 pt-3">
            <Link
              href="/notifications"
              className="mb-1 block rounded-lg px-2 py-1 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-slate-100"
            >
              Voir les notifications
            </Link>
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOut className="mr-2 h-4 w-4" />
              Se deconnecter
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
