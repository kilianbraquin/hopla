import { IconCircleMinus, IconSubtask } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { setParentTask, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { canHaveParentTask } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

export function useParentTaskMutation(taskId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (parentTaskId: number | null) => setParentTask(taskId, parentTaskId),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.parent_task_edit_failed()),
  });
}

export function TaskParentTaskMenuItems({
  task,
  MenuItem,
  onChoose,
}: {
  task: Pick<TaskSummary, "id" | "parentTask" | "subtaskProgress">;
  MenuItem: ComponentType<{ onSelect: () => void; children: ReactNode }>;
  onChoose: () => void;
}) {
  const changeParentTask = useParentTaskMutation(task.id);
  if (!canHaveParentTask(task)) {
    return null;
  }
  return (
    <>
      <MenuItem onSelect={onChoose}>
        <IconSubtask aria-hidden />
        {task.parentTask === null ? m.parent_task_choose() : m.parent_task_edit()}
      </MenuItem>
      {task.parentTask !== null && (
        <MenuItem onSelect={() => changeParentTask.mutate(null)}>
          <IconCircleMinus aria-hidden />
          {m.parent_task_remove()}
        </MenuItem>
      )}
    </>
  );
}
