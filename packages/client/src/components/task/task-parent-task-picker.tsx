import { TaskPicker } from "@/components/task/task-picker";
import { useParentTaskMutation } from "@/components/task/task-parent-task-controls";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { TaskSummary } from "@/lib/api";
import { restoreFocus } from "@/lib/dialog-focus";
import { m } from "@/paraglide/messages.js";

type TaskProps = { task: Pick<TaskSummary, "id" | "parentTask"> };

export function TaskParentTaskPicker({ task, onPicked }: TaskProps & { onPicked: () => void }) {
  const changeParentTask = useParentTaskMutation(task.id);
  return (
    <TaskPicker
      placeholder={m.parent_task_search_placeholder()}
      isCandidate={({ id, parentTask }) =>
        id !== task.id && id !== task.parentTask?.id && parentTask === null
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
