import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const QUIET_ACTION_CLASS_NAME = "text-muted-foreground hover:text-foreground";

// A row whose change waits for the backend takes no other one.
export const PENDING_ROW_CLASS_NAME = "pointer-events-none opacity-50";

export function InboxSection({
  icon,
  title,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  action: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="sticky top-0 z-10 mb-1 flex items-center justify-between gap-3 border-b bg-background pt-4 pb-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold [&>svg]:size-4">
          {icon}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// As tall as a line of the title of its section, so that a section with one is as tall as a
// section without.
export function InboxSectionAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="xs"
      className={`-my-0.5 -mr-1 ${QUIET_ACTION_CLASS_NAME}`}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}

// The target of a finger is larger than the button, up to the edges of the row.
export function InboxRowAction({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          className={`relative before:absolute before:-inset-2 pointer-fine:before:hidden pointer-coarse:[&_svg]:size-4! ${QUIET_ACTION_CLASS_NAME}`}
          onClick={onClick}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
