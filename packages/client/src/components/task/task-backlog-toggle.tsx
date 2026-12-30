import { IconEye, IconEyeOff } from "@tabler/icons-react";
import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsAnyDialogOpen } from "@/lib/foreground-dialog";
import { STATUS_LABELS } from "@/lib/task-statuses";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

const BACKLOG_HOTKEY: HotkeyChord = "B";

export function TaskBacklogToggle({
  isBacklogListed,
  onToggle,
}: {
  isBacklogListed: boolean;
  onToggle: () => void;
}) {
  const isAnyDialogOpen = useIsAnyDialogOpen();

  useHotkey(BACKLOG_HOTKEY, onToggle, {
    enabled: !isAnyDialogOpen,
    requireReset: true,
  });

  const Icon = isBacklogListed ? IconEye : IconEyeOff;
  const actionLabel = isBacklogListed ? m.backlog_hide() : m.backlog_show();
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
        <Button
          variant={isBacklogListed ? "outline" : "secondary"}
          size="sm"
          aria-label={actionLabel}
          className="gap-1.5 border-input"
          onClick={onToggle}
        >
          <Icon aria-hidden />
          <span className="@max-xl:sr-only">{STATUS_LABELS.BACKLOG}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {actionLabel}
        <HotkeyKeys hotkey={BACKLOG_HOTKEY} />
      </TooltipContent>
    </Tooltip>
  );
}
