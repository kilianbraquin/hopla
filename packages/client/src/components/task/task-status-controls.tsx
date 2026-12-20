import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { StatusIcon } from "@/components/status-icon";
import { setTaskStatus, type TaskStatus, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { ARCHIVED_STATUSES, STATUS_LABELS } from "@/lib/format";
import { useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

export const OPEN_STATUSES: TaskStatus[] = ["BACKLOG", "TODO", "IN_PROGRESS"];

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
  const { mutateAsync: synchronize } = useSynchronizationMutation();
  const setStatus = useMutation({
    mutationFn: (status: TaskStatus) => setTaskStatus(task.id, status),
    // Read when the change is asked for: the task can be read again with its new status before
    // the backend answers.
    onMutate: (newStatus) => ({
      isReopening:
        ARCHIVED_STATUSES.includes(task.status) && !ARCHIVED_STATUSES.includes(newStatus),
    }),
    onSuccess: (_nothing, _newStatus, { isReopening }) => {
      // The synchronization does not read the links of an archived task: the task is read again
      // once it has read them, as what it observed of them before would be shown as their current
      // status until then. A synchronization reads every query again once it succeeds, and tells
      // its failure with its own toast.
      if (isReopening) {
        return synchronize().catch(() => invalidateDatabaseQueries(queryClient));
      }
      return invalidateDatabaseQueries(queryClient);
    },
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
