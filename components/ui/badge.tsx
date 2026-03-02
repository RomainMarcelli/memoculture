import { cn } from "@/utils/cn";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg border border-slate-700 bg-slate-800/90 px-2 py-1 text-xs font-medium text-slate-200",
        className
      )}
      {...props}
    />
  );
}
