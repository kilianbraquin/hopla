import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import { useId, useState } from "react";
import { TaskPickerPopover, TaskPickerPopoverContent } from "@/components/task/task-picker";
import { taskReferencePillWidthStyle } from "@/components/task/task-reference-pill";
import { TaskRows } from "@/components/task/task-rows";
import { TaskSubtaskPicker } from "@/components/task/task-subtask-picker";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import { PopoverTrigger } from "@/components/ui/popover";
import type { TaskDetails } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

const ROW_BUTTON_CLASS_NAME =
  "-mx-2 flex w-[calc(100%+1rem)] items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

function AddSubtaskButton({ task }: { task: TaskDetails }) {
  return (
    <TaskPickerPopover>
      <PopoverTrigger
        // Each added subtask pushes the row down with its popover, which blocks the scroll of the
        // dialog: sticky keeps both in sight.
        className={cn(
          ROW_BUTTON_CLASS_NAME,
          "data-[state=open]:sticky data-[state=open]:bottom-0 data-[state=open]:z-10 data-[state=open]:bg-muted data-[state=open]:text-foreground",
        )}
      >
        <IconPlus className="size-4" aria-hidden />
        {m.subtask_add()}
      </PopoverTrigger>
      <TaskPickerPopoverContent align="start" aria-label={m.subtask_add()}>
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
      </div>
      {activeSubtasks.length > 0 && <TaskRows tasks={activeSubtasks} areSubtasksOfSelectedTask />}
      <AddSubtaskButton task={task} />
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
