import type { TaskStatus } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export const STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: m.status_backlog(),
  NEXT: m.status_next(),
  WAITING: m.status_waiting(),
  IN_PROGRESS: m.status_in_progress(),
  DONE: m.status_done(),
  CANCELED: m.status_canceled(),
};

export const ACTIVE_STATUSES = [
  "BACKLOG",
  "NEXT",
  "WAITING",
  "IN_PROGRESS",
] as const satisfies TaskStatus[];

export type ActiveTaskStatus = (typeof ACTIVE_STATUSES)[number];

export const ARCHIVED_STATUSES: TaskStatus[] = ["DONE", "CANCELED"];

export function isArchivedStatus(status: TaskStatus): boolean {
  return ARCHIVED_STATUSES.includes(status);
}

export function getTaskTitleClassName(status: TaskStatus): string | undefined {
  return status === "CANCELED" ? "text-muted-foreground line-through" : undefined;
}

function isTaskStatus(value: string): value is TaskStatus {
  return value in STATUS_LABELS;
}

export function parseTaskStatus(value: string): TaskStatus {
  if (!isTaskStatus(value)) {
    throw new Error(`Unknown task status: ${value}`);
  }
  return value;
}

export function parseActiveTaskStatus(value: string): ActiveTaskStatus {
  const status = ACTIVE_STATUSES.find((activeStatus) => activeStatus === value);
  if (status === undefined) {
    throw new Error(`Unknown active task status: ${value}`);
  }
  return status;
}
