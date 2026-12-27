import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TaskPicker } from "@/components/task/task-picker";
import { createTask, setParentTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { canHaveParentTask } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

export function TaskSubtaskPicker({ task }: { task: Pick<TaskSummary, "id"> }) {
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
            candidate.parentTask === null &&
            canHaveParentTask(candidate),
        )
      }
      onPick={attachSubtask.mutate}
      onCreate={createSubtask.mutate}
    />
  );
}
