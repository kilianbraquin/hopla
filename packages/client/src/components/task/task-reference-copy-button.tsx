import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { copyTaskReference, TASK_REFERENCE_PREFIX } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

export function TaskReferenceCopyButton({ taskId }: { taskId: number }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="-mr-1 -ml-1.5 inline-flex h-6 min-w-0 items-center rounded-md pr-1 pl-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
          onClick={() => copyTaskReference(taskId)}
        >
          <span className="truncate font-medium">
            <span className="font-normal text-muted-foreground">{TASK_REFERENCE_PREFIX}</span>#
            {taskId}
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent>{m.reference_copy()}</TooltipContent>
    </Tooltip>
  );
}
