import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setParentTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

export function useParentTaskMutation(taskId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (parentTaskId: number | null) => setParentTask(taskId, parentTaskId),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.parent_task_change_failed()),
  });
}

export function getChooseParentTaskLabel({ parentTask }: Pick<TaskSummary, "parentTask">): string {
  return parentTask === null ? m.parent_task_choose() : m.parent_task_change();
}
