import type { ReactNode } from "react";
import { LinkSkeleton } from "@/components/link-skeleton";

export function TaskSuggestionDetails({
  label,
  isPending,
  children,
}: {
  label: string;
  isPending: boolean;
  children: ReactNode;
}) {
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-xs leading-4 text-muted-foreground">
      <span className="whitespace-nowrap">{label}</span>
      {isPending && <LinkSkeleton className="h-3 w-32" />}
      {children}
    </span>
  );
}

// The separator stays with the detail it comes before, so that a line that wraps starts with a
// detail and never ends with a separator alone.
export function TaskSuggestionDetail({ children }: { children: ReactNode }) {
  return (
    <span className="whitespace-nowrap">
      · <span className="inline-flex items-center gap-1">{children}</span>
    </span>
  );
}
