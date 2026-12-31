import { IconX } from "@tabler/icons-react";
import type { HotkeyChord } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { RowElementProps } from "@/lib/inbox-task-suggestion-focus";
import { m } from "@/paraglide/messages.js";

export const ENLARGED_TOUCH_TARGET_CLASS_NAME =
  "relative before:absolute before:-inset-2 pointer-fine:before:hidden";

export function IgnoreTaskSuggestionButton({
  hotkey,
  onClick,
  ...rowElementProps
}: {
  hotkey?: HotkeyChord;
  onClick: () => void;
} & RowElementProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.inbox_ignore()}
          className={cn(
            "text-muted-foreground hover:text-foreground pointer-coarse:[&_svg]:size-4!",
            ENLARGED_TOUCH_TARGET_CLASS_NAME,
          )}
          onClick={onClick}
          {...rowElementProps}
        >
          <IconX aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {m.inbox_ignore()}
        {hotkey !== undefined && <HotkeyKeys hotkey={hotkey} />}
      </TooltipContent>
    </Tooltip>
  );
}
