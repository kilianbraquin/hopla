import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";

// A link is highlighted with the default color of a skeleton, which would hide it.
export function LinkSkeleton({ className }: { className: string }) {
  return <Skeleton className={cn("bg-muted-foreground/20", className)} />;
}
