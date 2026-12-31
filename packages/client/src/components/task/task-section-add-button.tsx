import { IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";

export function TaskSectionAddButton({
  label,
  hasTooltip = true,
  className,
  ...buttonProps
}: { label: string; hasTooltip?: boolean } & Omit<
  ComponentProps<typeof Button>,
  "variant" | "size" | "aria-label" | "children"
>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
        <Button
          {...buttonProps}
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          className={cn(
            "text-muted-foreground opacity-0 group-hover/section:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-60",
            className,
          )}
        >
          <IconPlus className="size-4" aria-hidden />
        </Button>
      </TooltipTrigger>
      {hasTooltip && <TooltipContent>{label}</TooltipContent>}
    </Tooltip>
  );
}
