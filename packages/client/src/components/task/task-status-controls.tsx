import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { TaskStatusPill } from "@/components/task/task-pill";
import { type TaskStatus, type TaskSummary, updateTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { parseTaskStatus } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

export function useTaskStatusControls(task: Pick<TaskSummary, "id" | "status">) {
  const queryClient = useQueryClient();
  const setStatus = useMutation({
    mutationFn: (status: TaskStatus) => updateTask(task.id, { status }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.status_edit_failed()),
  });
  const status = setStatus.isPending ? setStatus.variables : task.status;

  function changeStatus(selectedStatus: string) {
    setStatus.mutate(parseTaskStatus(selectedStatus));
  }

  return { status, changeStatus };
}

export function TaskStatusOptions({
  statuses,
  RadioItem,
}: {
  statuses: readonly TaskStatus[];
  RadioItem: ComponentType<{ value: string; children: ReactNode }>;
}) {
  return statuses.map((status) => (
    <RadioItem key={status} value={status}>
      <TaskStatusPill status={status} />
    </RadioItem>
  ));
}
