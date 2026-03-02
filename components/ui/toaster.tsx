"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/utils/cn";

export function Toaster() {
  const toasts = useUiStore((state) => state.toasts);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 mx-auto flex w-full max-w-md flex-col gap-2 px-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className={cn(
              "rounded-xl border px-4 py-3 text-sm shadow-lg",
              toast.type === "success" && "border-green-500/60 bg-green-500/10 text-green-200",
              toast.type === "error" && "border-red-500/60 bg-red-500/10 text-red-200",
              toast.type === "info" && "border-slate-600 bg-slate-800/90 text-slate-200"
            )}
          >
            {toast.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
