import { IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import type { CSSProperties } from "react";
import { TaskReferenceCopyButton } from "@/components/task/task-reference-copy-button";
import type { TaskStatus, TaskSummary } from "@/lib/api";
import { STATUS_LABELS } from "@/lib/task-statuses";

// Only the pill that copies its reference, which is a button, lights up: a click on another one acts on what holds it.
// The text colors are important so that they survive the highlight color a menu gives to the content of its items.
const STATUS_CLASS_NAMES: Record<TaskStatus, string> = {
  BACKLOG:
    "bg-status-backlog/5 text-status-backlog! ring-status-backlog/25 [button]:hover:ring-status-backlog",
  NEXT: "bg-status-next/15 text-status-next! ring-status-next/55 [button]:hover:ring-status-next",
  WAITING:
    "bg-status-waiting-background/70 text-status-waiting! ring-status-waiting/80 [button]:hover:ring-status-waiting",
  IN_PROGRESS:
    "bg-status-in-progress/20 text-status-in-progress! ring-status-in-progress/90 [button]:hover:bg-status-in-progress/30 [button]:hover:ring-status-in-progress",
  DONE: "bg-status-done/15 text-status-done! ring-status-done/65 [button]:hover:ring-status-done",
  // The color of the status is too dark for a text this small.
  CANCELED:
    "bg-status-canceled-background text-muted-foreground! ring-status-canceled/65 [button]:hover:ring-status-canceled",
};

const PILL_CLASS_NAME =
  "h-5 shrink-0 rounded-full px-1.5 text-xs leading-5 font-medium ring-1 ring-inset";
const REFERENCE_PILL_CLASS_NAME = cn(
  PILL_CLASS_NAME,
  "min-w-(--task-reference-pill-width) text-center tabular-nums",
);

// The pills of a view share the width of the longest one, so that its titles line up from a group to the next. Each pill
// resolves it in its own font, where `ch` is a little wider than its tabular digits.
export function taskReferencePillWidthStyle(tasks: Pick<TaskSummary, "id">[]): CSSProperties {
  const longestReferenceLength = Math.max(0, ...tasks.map((task) => `#${task.id}`.length));
  return {
    "--task-reference-pill-width": `calc(${longestReferenceLength}ch + var(--spacing) * 3)`,
  } as CSSProperties;
}

export function TaskStatusPill({ status }: { status: TaskStatus }) {
  return (
    <span data-slot="task-status-pill" className={cn(PILL_CLASS_NAME, STATUS_CLASS_NAMES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function TaskReferencePill({ task }: { task: Pick<TaskSummary, "id" | "status"> }) {
  return (
    <span className={cn(REFERENCE_PILL_CLASS_NAME, STATUS_CLASS_NAMES[task.status])}>
      #{task.id}
      <span className="sr-only">{STATUS_LABELS[task.status]}</span>
    </span>
  );
}

export function NewTaskPill({ status }: { status: TaskStatus }) {
  return (
    <span
      className={cn(
        REFERENCE_PILL_CLASS_NAME,
        "flex items-center justify-center",
        STATUS_CLASS_NAMES[status],
      )}
    >
      <IconPlus className="size-3.5" aria-hidden />
    </span>
  );
}

export function TaskReferencePillCopyButton({
  task,
  className,
}: {
  task: Pick<TaskSummary, "id" | "status">;
  className?: string;
}) {
  return (
    <TaskReferenceCopyButton
      taskId={task.id}
      className={cn(
        REFERENCE_PILL_CLASS_NAME,
        "cursor-pointer",
        STATUS_CLASS_NAMES[task.status],
        className,
      )}
    >
      #{task.id}
    </TaskReferenceCopyButton>
  );
}
