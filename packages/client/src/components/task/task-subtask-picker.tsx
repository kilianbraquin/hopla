import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { NEW_TASK_STATUS, TaskPicker, TaskPickerDialog } from "@/components/task/task-picker";
import { createTask, setParentTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { canHaveParentTask } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

type TaskProps = { task: Pick<TaskSummary, "id" | "project"> };

export function TaskSubtaskPicker({ task }: TaskProps) {
  const queryClient = useQueryClient();
  const additionCallbacks = {
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_add_failed()),
  };
  const attachSubtask = useMutation({
    mutationFn: (subtaskId: number) => setParentTask(subtaskId, task.id),
    ...additionCallbacks,
  });
  const createSubtask = useMutation({
    mutationFn: (title: string) =>
      createTask({ title, status: NEW_TASK_STATUS, parentTaskId: task.id }),
    ...additionCallbacks,
  });

  return (
    <TaskPicker
      task={task}
      placeholder={m.subtask_search_placeholder()}
      canPick={(otherTask) => otherTask.parentTask === null && canHaveParentTask(otherTask)}
      onPick={({ id }) => attachSubtask.mutate(id)}
      onCreate={createSubtask.mutate}
    />
  );
}

export function TaskSubtaskPickerDialog({
  task,
  open,
  onOpenChange,
}: TaskProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <TaskPickerDialog title={m.subtask_add()} open={open} onOpenChange={onOpenChange}>
      <TaskSubtaskPicker task={task} />
    </TaskPickerDialog>
  );
}
