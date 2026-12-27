import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TaskPicker } from "@/components/task/task-picker";
import { createTask, setParentTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

export function TaskSubtaskPicker({ task }: { task: Pick<TaskSummary, "id"> }) {
  const queryClient = useQueryClient();
  const attachSubtask = useMutation({
    mutationFn: (subtaskId: number) => setParentTask(subtaskId, task.id),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_add_failed()),
  });
  const createSubtask = useMutation({
    mutationFn: (title: string) => createTask({ title, status: "BACKLOG", parentTaskId: task.id }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_add_failed()),
  });

  return (
    <TaskPicker
      placeholder={m.subtask_search_placeholder()}
      isCandidate={({ id, parentTask, subtaskProgress }) =>
        id !== task.id && parentTask === null && subtaskProgress === null
      }
      onPick={attachSubtask.mutate}
      onCreate={createSubtask.mutate}
    />
  );
}
