import { IconX } from "@tabler/icons-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

export function CloseButton(props: ComponentProps<typeof Button>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.action_close()}
          className="text-muted-foreground"
          {...props}
        >
          <IconX aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.action_close()}</TooltipContent>
    </Tooltip>
  );
}
