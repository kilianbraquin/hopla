import { cn } from "cn";
import type { ComponentProps } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { copyTaskReference } from "@/lib/task-reference";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

export function TaskReferenceCopyButton({
  taskId,
  className,
  children,
}: { taskId: number } & Pick<ComponentProps<"button">, "className" | "children">) {
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
        <button
          type="button"
          // An outline rather than a ring, which would replace the one a reference pill has.
          className={cn("focus-visible:outline-3 focus-visible:outline-ring/50", className)}
          onClick={() => copyTaskReference(taskId)}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{m.reference_copy()}</TooltipContent>
    </Tooltip>
  );
}
