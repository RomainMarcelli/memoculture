import { cn } from "@/utils/cn";

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("input-base w-full appearance-none", className)} {...props} />;
}
