import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import { useId, useState } from "react";
import { TaskPickerPopover, TaskPickerPopoverContent } from "@/components/task/task-picker";
import { taskReferencePillWidthStyle } from "@/components/task/task-reference-pill";
import { TaskRows } from "@/components/task/task-rows";
import { TaskSubtaskPicker } from "@/components/task/task-subtask-picker";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import { Button } from "@/components/ui/button";
import { PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { TaskDetails } from "@/lib/api";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

const ROW_BUTTON_CLASS_NAME =
  "-mx-2 flex w-[calc(100%+1rem)] items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

function AddSubtaskButton({ task }: { task: TaskDetails }) {
  return (
    <TaskPickerPopover>
      <Tooltip>
        <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={m.subtask_add()}
              className="-mr-2 ml-auto text-muted-foreground"
            >
              <IconPlus aria-hidden />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{m.subtask_add()}</TooltipContent>
      </Tooltip>
      <TaskPickerPopoverContent align="end" aria-label={m.subtask_add()}>
        <TaskSubtaskPicker task={task} />
      </TaskPickerPopoverContent>
    </TaskPickerPopover>
  );
}

export function TaskSubtasks({ task }: { task: TaskDetails }) {
  const { subtasks, subtaskProgress } = task;
  const headingId = useId();
  const [areArchivedSubtasksShown, setAreArchivedSubtasksShown] = useState(false);
  const activeSubtasks = subtasks.filter((subtask) => subtask.archivedAt === null);
  const archivedSubtasks = subtasks.filter((subtask) => subtask.archivedAt !== null);

  return (
    <section aria-labelledby={headingId} style={taskReferencePillWidthStyle(subtasks)}>
      <div className="mb-1 flex h-8 items-center gap-2">
        <h2 id={headingId} className="text-sm font-semibold">
          {m.label_subtasks()}
        </h2>
        <TaskSubtaskProgress subtaskProgress={subtaskProgress} />
        <AddSubtaskButton task={task} />
      </div>
      {activeSubtasks.length > 0 && <TaskRows tasks={activeSubtasks} areSubtasksOfSelectedTask />}
      {archivedSubtasks.length > 0 && (
        <button
          type="button"
          aria-expanded={areArchivedSubtasksShown}
          className={ROW_BUTTON_CLASS_NAME}
          onClick={() => setAreArchivedSubtasksShown(!areArchivedSubtasksShown)}
        >
          <IconChevronRight
            className={cn("size-4", areArchivedSubtasksShown && "rotate-90")}
            aria-hidden
          />
          {m.subtasks_archived()}
        </button>
      )}
      {areArchivedSubtasksShown && <TaskRows tasks={archivedSubtasks} areSubtasksOfSelectedTask />}
    </section>
  );
}
