import { IconChevronDown } from "@tabler/icons-react";
import { cn } from "cn";

// The highlight of a value reaches out of its cell, so that the value stays aligned with its label.
export const PROPERTY_TRIGGER_CLASS_NAME =
  "group/property-trigger -mr-2 -ml-3 flex items-center justify-between gap-2 rounded-md py-1.5 pr-2 pl-3 outline-none transition-colors duration-100 hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset data-[state=open]:bg-muted";

// A menu that closes stays for its animation, and would still take a click.
export const NO_CLOSING_ANIMATION_CLASS_NAME = "data-[state=closed]:animate-none";

export function TaskPropertyActionIcon({ className }: { className?: string }) {
  return (
    <IconChevronDown
      aria-hidden
      className={cn(
        "size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-100 group-hover/property-trigger:opacity-100 group-focus-visible/property-trigger:opacity-100 group-data-[state=open]/property-trigger:opacity-100 pointer-coarse:opacity-60",
        className,
      )}
    />
  );
}
