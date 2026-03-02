import { cn } from "@/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-shimmer rounded-xl bg-slate-800 bg-[length:1000px_100%]", className)} />;
}
