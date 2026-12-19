import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

// The background is translucent, so that a badge still shows on the highlight of its row.
export function LinkBadge({ className, ...props }: Omit<ComponentProps<typeof Badge>, "variant">) {
  return (
    <Badge
      variant="secondary"
      className={cn("max-w-full bg-foreground/10", className)}
      {...props}
    />
  );
}

// A project of Jira names its own statuses, which can be longer than the row.
export function LinkBadgeLabel({ children }: { children: ReactNode }) {
  return <span className="min-w-0 truncate">{children}</span>;
}
