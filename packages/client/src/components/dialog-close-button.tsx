import { IconX } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

export function DialogCloseButton() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.action_close()}
            className="text-muted-foreground"
          >
            <IconX aria-hidden />
          </Button>
        </DialogClose>
      </TooltipTrigger>
      <TooltipContent>{m.action_close()}</TooltipContent>
    </Tooltip>
  );
}
