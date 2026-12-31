import { IconX } from "@tabler/icons-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

export const ENLARGED_TOUCH_TARGET_CLASS_NAME =
  "relative before:absolute before:-inset-2 pointer-fine:before:hidden";

export function IgnoreTaskSuggestionButton({ onClick }: { onClick: () => void }) {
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
        >
          <IconX aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.inbox_ignore()}</TooltipContent>
    </Tooltip>
  );
}
