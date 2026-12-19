import { cn } from "cn";
import type { ComponentProps } from "react";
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
