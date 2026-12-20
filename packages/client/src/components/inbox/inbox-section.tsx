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
      <div className="mb-1 flex items-center justify-between gap-3 border-b pb-2">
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
          className={QUIET_ACTION_CLASS_NAME}
          onClick={onClick}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
