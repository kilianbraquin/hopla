import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TaskPicker, TaskPickerDialog } from "@/components/task/task-picker";
import { createTask, setParentTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { canHaveParentTask } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

type TaskProps = { task: Pick<TaskSummary, "id"> };

// Picking the subtask of another task takes it out of that one, which is rarely what is wanted.
function rankCandidate({ parentTask }: TaskSummary): number {
  return parentTask === null ? 0 : 1;
}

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
    mutationFn: (title: string) => createTask({ title, status: "BACKLOG", parentTaskId: task.id }),
    ...additionCallbacks,
  });

  return (
    <TaskPicker
      placeholder={m.subtask_search_placeholder()}
      keepCandidates={(tasks) =>
        tasks.filter(
          (candidate) =>
            candidate.id !== task.id &&
            candidate.parentTask?.id !== task.id &&
            canHaveParentTask(candidate),
        )
      }
      rankWithoutQuery={rankCandidate}
      onPick={attachSubtask.mutate}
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
