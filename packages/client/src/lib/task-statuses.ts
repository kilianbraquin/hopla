import type { TaskStatus } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export const STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: m.status_backlog(),
  NEXT: m.status_next(),
  IN_PROGRESS: m.status_in_progress(),
  DONE: m.status_done(),
  CANCELED: m.status_canceled(),
};

export const ACTIVE_STATUSES = ["BACKLOG", "NEXT", "IN_PROGRESS"] as const satisfies TaskStatus[];

export const ARCHIVED_STATUSES: TaskStatus[] = ["DONE", "CANCELED"];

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
