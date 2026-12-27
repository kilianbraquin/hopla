import { TaskPicker } from "@/components/task/task-picker";
import { useParentTaskMutation } from "@/components/task/task-parent-task-controls";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { TaskSummary } from "@/lib/api";
import { restoreFocus } from "@/lib/dialog-focus";
import { canHaveSubtasks } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

type TaskProps = { task: Pick<TaskSummary, "id" | "parentTask"> };

// The tasks that already have subtasks are the likely ones.
function putParentTasksFirst(tasks: TaskSummary[]): TaskSummary[] {
  return [
    ...tasks.filter((task) => task.subtaskProgress !== null),
    ...tasks.filter((task) => task.subtaskProgress === null),
  ];
}

export function TaskParentTaskPicker({ task, onPicked }: TaskProps & { onPicked: () => void }) {
  const changeParentTask = useParentTaskMutation(task.id);
  return (
    <TaskPicker
      placeholder={m.parent_task_search_placeholder()}
      keepCandidates={(tasks) =>
        putParentTasksFirst(
          tasks.filter(
            (candidate) =>
              candidate.id !== task.id &&
              candidate.id !== task.parentTask?.id &&
              canHaveSubtasks(candidate),
          ),
        )
      }
      onPick={(parentTaskId) => {
        changeParentTask.mutate(parentTaskId);
        onPicked();
      }}
    />
  );
}

export function TaskParentTaskDialog({
  task,
  open,
  onOpenChange,
}: TaskProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-1/3 translate-y-0 overflow-hidden p-0"
        onCloseAutoFocus={restoreFocus}
      >
        <DialogTitle className="sr-only">{m.parent_task_edit()}</DialogTitle>
        <TaskParentTaskPicker task={task} onPicked={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
