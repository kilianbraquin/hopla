import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { STATUS_LABELS } from "@/lib/task-statuses";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function TaskBacklogToggle({
  isBacklogListed,
  onToggle,
}: {
  isBacklogListed: boolean;
  onToggle: () => void;
}) {
  const Icon = isBacklogListed ? IconEye : IconEyeOff;
  const actionLabel = isBacklogListed ? m.backlog_hide() : m.backlog_show();
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
        <Button
          variant={isBacklogListed ? "outline" : "secondary"}
          size="sm"
          aria-label={actionLabel}
          className={cn("gap-1.5", !isBacklogListed && "border-input")}
          onClick={onToggle}
        >
          <Icon aria-hidden />
          <span className="@max-xl:sr-only">{STATUS_LABELS.BACKLOG}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{actionLabel}</TooltipContent>
    </Tooltip>
  );
}
