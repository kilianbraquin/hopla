import { IconX } from "@tabler/icons-react";
import { taskReferencePillWidthStyle } from "@/components/task/task-pill";
import { TaskRows } from "@/components/task/task-rows";
import { TaskWaitingForCard } from "@/components/task/task-waiting-for-card";
import { useTaskWaitingForControls } from "@/components/task/task-waiting-for-controls";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { TaskDetails, TaskSummary } from "@/lib/api";
import { toWaitingFor } from "@/lib/awaited-tasks";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";
import { m } from "@/paraglide/messages.js";

function RemoveAwaitedTaskButton({ onRemove }: { onRemove: () => void }) {
  // A tooltip that can be hovered stays open while the pointer goes through it to the next row.
  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
        {/* Over the link of the row, which covers it, and without making the row taller. */}
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={m.awaited_task_remove()}
          className="relative z-10 -my-0.5 text-muted-foreground opacity-0 group-hover/task-row:opacity-100 hover:bg-foreground/10! hover:text-foreground focus-visible:opacity-100 pointer-coarse:opacity-60"
          onClick={onRemove}
        >
          <IconX aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.awaited_task_remove()}</TooltipContent>
    </Tooltip>
  );
}

export function TaskAwaitedTasks({
  task,
}: {
  task: Pick<TaskDetails, "id" | "waitingFor" | "awaitedTaskSummaries">;
}) {
  const { waitingFor, changeWaitingFor } = useTaskWaitingForControls(task);
  const awaitedTasks = waitingFor?.kind === "tasks" ? waitingFor.tasks : [];
  const awaitedTaskSummaries = task.awaitedTaskSummaries.filter((summary) =>
    awaitedTasks.some(({ id }) => id === summary.id),
  );
  const activeTaskSummaries = awaitedTaskSummaries.filter(({ archivedAt }) => archivedAt === null);
  const archivedTaskSummaries = awaitedTaskSummaries.filter(
    ({ archivedAt }) => archivedAt !== null,
  );

  function removeAwaitedTask(taskId: number) {
    changeWaitingFor(
      toWaitingFor(awaitedTasks.filter(({ id }) => id !== taskId)),
      m.awaited_task_removed(),
    );
  }

  function renderRemoveButton({ id }: TaskSummary) {
    return <RemoveAwaitedTaskButton onRemove={() => removeAwaitedTask(id)} />;
  }

  if (awaitedTaskSummaries.length === 0) {
    return null;
  }
  return (
    <TaskWaitingForCard
      title={activeTaskSummaries.length > 0 ? m.waiting_for_tasks() : m.awaited_tasks()}
      style={taskReferencePillWidthStyle(awaitedTaskSummaries)}
    >
      {activeTaskSummaries.length > 0 && (
        <TaskRows tasks={activeTaskSummaries} renderRowEnd={renderRemoveButton} />
      )}
      {archivedTaskSummaries.length > 0 && (
        <div className="text-muted-foreground">
          <TaskRows tasks={archivedTaskSummaries} renderRowEnd={renderRemoveButton} />
        </div>
      )}
    </TaskWaitingForCard>
  );
}
