import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { StatusIcon } from "@/components/status-icon";
import { setTaskStatus, type TaskStatus, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { STATUS_LABELS } from "@/lib/format";
import { m } from "@/paraglide/messages.js";

export const OPEN_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "WAITING"];

function isTaskStatus(value: string): value is TaskStatus {
  return value in STATUS_LABELS;
}

export function parseTaskStatus(value: string): TaskStatus {
  if (!isTaskStatus(value)) {
    throw new Error(`Unknown task status: ${value}`);
  }
  return value;
}

export function useTaskStatusControls(task: Pick<TaskSummary, "id" | "status">) {
  const queryClient = useQueryClient();
  const setStatus = useMutation({
    mutationFn: (status: TaskStatus) => setTaskStatus(task.id, status),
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
  statuses: TaskStatus[];
  RadioItem: ComponentType<{ value: string; children: ReactNode }>;
}) {
  return statuses.map((status) => (
    <RadioItem key={status} value={status}>
      <StatusIcon status={status} />
      {STATUS_LABELS[status]}
    </RadioItem>
  ));
}
