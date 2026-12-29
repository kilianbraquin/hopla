import { IconX } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isRepeatedClick } from "@/lib/inbox-task-suggestions";
import { m } from "@/paraglide/messages.js";

// The target of a finger is larger than the button, up to the edges of the row.
export function IgnoreTaskSuggestionButton({ onClick }: { onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.inbox_ignore()}
          className="relative text-muted-foreground before:absolute before:-inset-2 hover:text-foreground pointer-fine:before:hidden pointer-coarse:[&_svg]:size-4!"
          onClick={(event) => {
            if (!isRepeatedClick(event)) {
              onClick();
            }
          }}
        >
          <IconX aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.inbox_ignore()}</TooltipContent>
    </Tooltip>
  );
}
