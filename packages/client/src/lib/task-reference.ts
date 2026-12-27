import { toast } from "sonner";
import { m } from "@/paraglide/messages.js";

export const TASK_REFERENCE_PREFIX = "Hopla";

export function formatTaskReference(taskId: number): string {
  return `${TASK_REFERENCE_PREFIX}#${taskId}`;
}

const TASK_REFERENCE = new RegExp(String.raw`^(?:${TASK_REFERENCE_PREFIX})?#(?<taskId>\d+)$`, "i");

export function parseTaskReference(text: string): number | null {
  const taskId = TASK_REFERENCE.exec(text)?.groups?.taskId;
  return taskId === undefined ? null : Number(taskId);
}

const NUMBER = /^\d+$/;

export function parseNumber(text: string): number | null {
  return NUMBER.test(text) ? Number(text) : null;
}

export function taskPath(taskId: number): string {
  return `/tasks/${taskId}`;
}

const TASK_PATH = /^\/tasks\/(?<taskId>\d+)$/;

export function parseTaskPath(path: string): number | null {
  const taskId = TASK_PATH.exec(path)?.groups?.taskId;
  return taskId === undefined ? null : Number(taskId);
}

export function copyTaskReference(taskId: number): void {
  const reference = formatTaskReference(taskId);
  navigator.clipboard.writeText(reference).then(
    () => toast.success(m.reference_copied({ reference })),
    () => toast.error(m.reference_copy_failed()),
  );
}
