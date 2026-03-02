import { cn } from "@/utils/cn";

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("input-base min-h-28 w-full resize-y", className)} {...props} />;
}
