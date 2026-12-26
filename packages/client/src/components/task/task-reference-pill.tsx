import { cn } from "cn";
import type { CSSProperties } from "react";
import { TaskReferenceCopyButton } from "@/components/task/task-reference-copy-button";
import type { TaskStatus, TaskSummary } from "@/lib/api";

const STATUS_CLASS_NAMES: Record<TaskStatus, string> = {
  BACKLOG: "text-status-backlog ring-status-backlog/50 hover:bg-status-backlog/20",
  NEXT: "text-status-next ring-status-next hover:bg-status-next/20",
  IN_PROGRESS:
    "bg-status-in-progress/20 text-status-in-progress ring-status-in-progress hover:bg-status-in-progress/35",
  DONE: "bg-status-done text-background ring-status-done hover:bg-status-done/80",
  CANCELED: "text-status-canceled ring-status-canceled/60 hover:bg-status-canceled/20",
};

// The pills of a view share the width of the longest one, so that its titles line up from a group to the next. Each pill
// resolves it in its own font, where `ch` is the width of a digit: the pixel makes up for the hash, which is wider.
export function taskReferencePillWidthStyle(tasks: Pick<TaskSummary, "id">[]): CSSProperties {
  const longestReferenceLength = Math.max(...tasks.map((task) => `#${task.id}`.length));
  return {
    "--task-reference-pill-width": `calc(${longestReferenceLength}ch + var(--spacing) * 3 + 1px)`,
  } as CSSProperties;
}

export function TaskReferencePill({ task }: { task: Pick<TaskSummary, "id" | "status"> }) {
  return (
    <TaskReferenceCopyButton
      taskId={task.id}
      className={cn(
        // The area that reacts to a click is as tall as a row of one line, which the pill is not.
        "relative z-10 h-5 min-w-(--task-reference-pill-width) shrink-0 cursor-pointer rounded-full px-1.5 text-center text-xs font-medium tabular-nums ring-1 ring-inset before:absolute before:inset-x-0 before:-inset-y-1.5",
        STATUS_CLASS_NAMES[task.status],
      )}
    >
      #{task.id}
    </TaskReferenceCopyButton>
  );
}
