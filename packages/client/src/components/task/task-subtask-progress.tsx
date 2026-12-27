import { IconSubtask } from "@tabler/icons-react";
import { cn } from "cn";
import type { TaskSummary } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function TaskSubtaskProgress({
  subtaskProgress,
  className,
}: {
  subtaskProgress: TaskSummary["subtaskProgress"];
  className?: string;
}) {
  // A parent task whose subtasks are all canceled has nothing to count.
  if (subtaskProgress === null || subtaskProgress.total === 0) {
    return null;
  }
  const label = m.subtasks_done(subtaskProgress);
  return (
    <span
      title={label}
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-md bg-muted px-1.5 align-top text-xs font-medium whitespace-nowrap text-foreground tabular-nums",
        className,
      )}
    >
      <IconSubtask className="size-3.5 text-muted-foreground" aria-hidden />
      <span className="sr-only">{label}</span>
      <span aria-hidden>
        {subtaskProgress.done}/{subtaskProgress.total}
      </span>
    </span>
  );
}
