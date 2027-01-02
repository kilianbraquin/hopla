import { cn } from "cn";
import { Link, useSearchParams } from "react-router";
import { TaskReferencePill, taskReferencePillWidthStyle } from "@/components/task/task-pill";
import { TaskWaitingForCard } from "@/components/task/task-waiting-for-card";
import type { AwaitedTask } from "@/lib/api";
import { keepActiveTasks } from "@/lib/awaited-tasks";
import { withSelectedTask } from "@/lib/selected-task";
import { getTaskTitleClassName, isArchivedStatus } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

export function TaskAwaitedTasks({ awaitedTasks }: { awaitedTasks: AwaitedTask[] }) {
  const [searchParams] = useSearchParams();
  const activeTasks = keepActiveTasks(awaitedTasks);
  const archivedTasks = awaitedTasks.filter(({ status }) => isArchivedStatus(status));

  return (
    <TaskWaitingForCard
      title={activeTasks.length > 0 ? m.waiting_for_tasks() : m.awaited_tasks()}
      style={taskReferencePillWidthStyle(awaitedTasks)}
    >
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
    </TaskWaitingForCard>
  );
}
