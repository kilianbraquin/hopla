import { cn } from "cn";
import type { ComponentProps } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { copyTaskReference } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

export function TaskReferenceCopyButton({
  taskId,
  className,
  children,
}: { taskId: number } & Pick<ComponentProps<"button">, "className" | "children">) {
  return (
    <Tooltip>
      {/* The menu of a row gives the focus back to the button it was opened on, which would reopen its tooltip. */}
      <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
        <button
          type="button"
          className={cn(
            "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            className,
          )}
          onClick={() => copyTaskReference(taskId)}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{m.reference_copy()}</TooltipContent>
    </Tooltip>
  );
}
