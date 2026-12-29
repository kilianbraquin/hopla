import { IconX } from "@tabler/icons-react";
import type { HotkeyChord } from "@tanstack/react-hotkeys";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

// The target of a finger is larger than the button, up to the edges of the row.
export function IgnoreTaskSuggestionButton({
  hotkey,
  onClick,
}: {
  hotkey?: HotkeyChord;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.inbox_ignore()}
          className="relative text-muted-foreground before:absolute before:-inset-2 hover:text-foreground pointer-fine:before:hidden pointer-coarse:[&_svg]:size-4!"
          onClick={onClick}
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
