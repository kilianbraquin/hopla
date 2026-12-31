import { IconPlus, type TablerIcon } from "@tabler/icons-react";
import { cn } from "cn";
import type { ReactNode } from "react";

// The highlight of a value reaches out of its cell, so that the value stays aligned with its label.
const PROPERTY_VALUE_BOX_CLASS_NAME = "-mr-2 -ml-3 rounded-md py-1.5 pr-2 pl-3";

export const PROPERTY_TRIGGER_CLASS_NAME = cn(
  PROPERTY_VALUE_BOX_CLASS_NAME,
  "group/property-trigger flex items-center justify-between gap-2 outline-none transition-colors duration-100 hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset data-[state=open]:bg-muted",
);

// The field that takes the place of `TaskPropertyPlaceholder` keeps its icon and its text where they are.
export const PROPERTY_TEXT_FIELD_CLASS_NAME = cn(
  PROPERTY_VALUE_BOX_CLASS_NAME,
  "gap-1.5 ring-inset",
);

// A menu that closes stays for its animation, and would still take a click.
export const NO_CLOSING_ANIMATION_CLASS_NAME = "data-[state=closed]:animate-none";

export function TaskPropertyTriggerIcon({
  Icon,
  className,
}: {
  Icon: TablerIcon;
  className?: string;
}) {
  return (
    <Icon
      aria-hidden
      className={cn(
        "size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-100 group-hover/property-trigger:opacity-100 group-focus-visible/property-trigger:opacity-100 group-data-[state=open]/property-trigger:opacity-100 pointer-coarse:opacity-60",
        className,
      )}
    />
  );
}

export function TaskPropertyPlaceholder({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-sm text-muted-foreground/70 transition-colors duration-100 group-hover/property-trigger:text-foreground group-data-[state=open]/property-trigger:text-foreground">
      <IconPlus className="size-4" aria-hidden />
      {children}
    </span>
  );
}
