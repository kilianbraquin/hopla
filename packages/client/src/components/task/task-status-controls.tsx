import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import { StatusIcon } from "@/components/status-icon";
import { setTaskStatus, type TaskStatus, type TaskSummary } from "@/lib/api";
import {
  invalidateDatabaseQueries,
  invalidateDatabaseQueriesOtherThanTask,
} from "@/lib/database-queries";
import { ARCHIVED_STATUSES, STATUS_LABELS } from "@/lib/format";
import { useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

export const ACTIVE_STATUSES = ["BACKLOG", "TODO", "IN_PROGRESS"] as const satisfies TaskStatus[];
export type ActiveTaskStatus = (typeof ACTIVE_STATUSES)[number];

function isTaskStatus(value: string): value is TaskStatus {
  return value in STATUS_LABELS;
}

export function parseTaskStatus(value: string): TaskStatus {
  if (!isTaskStatus(value)) {
    throw new Error(`Unknown task status: ${value}`);
  }
  return value;
}

export function useTaskStatusControls(task: Pick<TaskSummary, "id" | "status" | "links">) {
  const queryClient = useQueryClient();
  const { mutateAsync: synchronize } = useSynchronizationMutation();
  const hasReadLinks = useReadLinksOfEnabledIntegrations(task.links).length > 0;
  const setStatus = useMutation({
    mutationFn: (status: TaskStatus) => setTaskStatus(task.id, status),
    // Read when the change is asked for: the task can be read again with its new status before
    // the backend answers.
    onMutate: (newStatus) => ({
      isReopeningWithReadLinks:
        hasReadLinks &&
        ARCHIVED_STATUSES.includes(task.status) &&
        !ARCHIVED_STATUSES.includes(newStatus),
    }),
    onSuccess: (_nothing, _newStatus, { isReopeningWithReadLinks }) => {
      if (!isReopeningWithReadLinks) {
        return invalidateDatabaseQueries(queryClient);
      }
      // The synchronization does not read the links of an archived task: the task itself is read
      // again once it has read them, as what it observed of them before would be shown as their
      // current status until then. A synchronization reads every query again once it succeeds, and
      // tells its failure with its own toast.
      return Promise.all([
        invalidateDatabaseQueriesOtherThanTask(queryClient, task.id),
        synchronize().catch(() => invalidateDatabaseQueries(queryClient)),
      ]);
    },
    onError: () => toast.error(m.status_edit_failed()),
  });
  const status = setStatus.isPending ? setStatus.variables : task.status;

  function changeStatus(selectedStatus: string) {
    setStatus.mutate(parseTaskStatus(selectedStatus));
  }

  return { status, changeStatus };
}

export function TaskStatusLabel({ status }: { status: TaskStatus }) {
  return (
    <>
      <StatusIcon status={status} />
      {STATUS_LABELS[status]}
    </>
  );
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
      <TaskStatusLabel status={status} />
    </RadioItem>
  ));
}
