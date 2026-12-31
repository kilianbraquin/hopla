import { IconDots } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps, ReactNode, Ref } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function MoreActionsMenu({
  buttonRef,
  buttonClassName,
  buttonSize = "icon-sm",
  align = "start",
  hasTooltip = true,
  onCloseAutoFocus,
  children,
}: {
  buttonRef?: Ref<HTMLButtonElement>;
  buttonClassName?: string;
  buttonSize?: "icon-sm" | "icon-xs";
  align?: ComponentProps<typeof DropdownMenuContent>["align"];
  hasTooltip?: boolean;
  onCloseAutoFocus?: ComponentProps<typeof DropdownMenuContent>["onCloseAutoFocus"];
  children: ReactNode;
}) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
          <DropdownMenuTrigger asChild>
            <Button
              ref={buttonRef}
              variant="ghost"
              size={buttonSize}
              aria-label={m.label_more_actions()}
              className={cn("text-muted-foreground", buttonClassName)}
            >
              <IconDots className={buttonSize === "icon-sm" ? "size-6" : "size-5"} aria-hidden />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        {hasTooltip && <TooltipContent>{m.label_more_actions()}</TooltipContent>}
      </Tooltip>
      <DropdownMenuContent align={align} className="w-auto" onCloseAutoFocus={onCloseAutoFocus}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
