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
    <span className="block overflow-hidden text-xs leading-4 text-muted-foreground">
      <span className="-ml-4 flex flex-wrap items-center">
        <span className="pl-4 whitespace-nowrap text-foreground">{label}</span>
        {isPending && <LinkSkeleton className="ml-4 h-3 w-32" />}
        {children}
      </span>
    </span>
  );
}

// Each detail holds the separator before it, which the left edge of the details cuts when the detail
// starts a line.
export function TaskSuggestionDetail({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-flex items-center gap-1 pl-4 whitespace-nowrap before:absolute before:top-1/2 before:left-2 before:h-3 before:w-px before:-translate-y-1/2 before:bg-foreground/20">
      {children}
    </span>
  );
}
