import { cn } from "cn";
import { useId } from "react";
import { Link, useSearchParams } from "react-router";
import { TaskReferencePill, taskReferencePillWidthStyle } from "@/components/task/task-pill";
import type { AwaitedTask } from "@/lib/api";
import { keepActiveTasks } from "@/lib/awaited-tasks";
import { withSelectedTask } from "@/lib/selected-task";
import { getTaskTitleClassName, isArchivedStatus } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

export function TaskAwaitedTasks({ awaitedTasks }: { awaitedTasks: AwaitedTask[] }) {
  const headingId = useId();
  const [searchParams] = useSearchParams();
  const activeTasks = keepActiveTasks(awaitedTasks);
  const archivedTasks = awaitedTasks.filter(({ status }) => isArchivedStatus(status));

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border bg-card px-4 py-3"
      style={taskReferencePillWidthStyle(awaitedTasks)}
    >
      <h2 id={headingId} className="mb-1 text-sm font-semibold">
        {activeTasks.length > 0 ? m.waiting_for_tasks() : m.awaited_tasks()}
      </h2>
      <ul>
        {[...activeTasks, ...archivedTasks].map((awaitedTask) => (
          <li key={awaitedTask.id}>
            <Link
              to={{ search: withSelectedTask(searchParams, awaitedTask.id).toString() }}
              className="-mx-2 flex items-start gap-3 rounded-md px-2 py-1.5 text-sm outline-none transition-colors duration-100 hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <TaskReferencePill task={awaitedTask} />
              <span
                className={cn(
                  "min-w-0 leading-5 wrap-break-word",
                  isArchivedStatus(awaitedTask.status) && "text-muted-foreground",
                  getTaskTitleClassName(awaitedTask.status),
                )}
              >
                {awaitedTask.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
