import { IconChevronRight } from "@tabler/icons-react";
import { cn } from "cn";
import { useId, useState } from "react";
import { taskReferencePillWidthStyle } from "@/components/task/task-reference-pill";
import { TaskRows } from "@/components/task/task-rows";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import type { TaskDetails } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function TaskSubtasks({
  subtasks,
  subtaskProgress,
}: Pick<TaskDetails, "subtasks" | "subtaskProgress">) {
  const headingId = useId();
  const [areArchivedSubtasksShown, setAreArchivedSubtasksShown] = useState(false);
  const activeSubtasks = subtasks.filter((subtask) => subtask.archivedAt === null);
  const archivedSubtasks = subtasks.filter((subtask) => subtask.archivedAt !== null);
  const subtaskIds = new Set(subtasks.map((subtask) => subtask.id));

  return (
    <section aria-labelledby={headingId} style={taskReferencePillWidthStyle(subtasks)}>
      <div className="mb-1 flex h-8 items-center gap-2">
        <h2 id={headingId} className="text-sm font-semibold">
          {m.label_subtasks()}
        </h2>
        <TaskSubtaskProgress subtaskProgress={subtaskProgress} />
      </div>
      {activeSubtasks.length > 0 && <TaskRows tasks={activeSubtasks} listedTaskIds={subtaskIds} />}
      {archivedSubtasks.length > 0 && (
        <button
          type="button"
          aria-expanded={areArchivedSubtasksShown}
          className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          onClick={() => setAreArchivedSubtasksShown(!areArchivedSubtasksShown)}
        >
          <IconChevronRight
            className={cn("size-4", areArchivedSubtasksShown && "rotate-90")}
            aria-hidden
          />
          {m.subtasks_archived()}
        </button>
      )}
      {areArchivedSubtasksShown && <TaskRows tasks={archivedSubtasks} listedTaskIds={subtaskIds} />}
    </section>
  );
}
