"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/utils/cn";

export function Toaster() {
  const toasts = useUiStore((state) => state.toasts);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 24, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.98 }}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur",
              toast.type === "success" && "border-emerald-500/60 bg-emerald-500/10 text-emerald-100",
              toast.type === "error" && "border-rose-500/60 bg-rose-500/10 text-rose-100",
              toast.type === "info" && "border-slate-600 bg-slate-900/95 text-slate-200"
            )}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4" />
            ) : toast.type === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4" />
            ) : (
              <Info className="mt-0.5 h-4 w-4" />
            )}
            <p>{toast.message}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
