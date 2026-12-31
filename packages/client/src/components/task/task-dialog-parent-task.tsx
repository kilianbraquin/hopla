import { Link, useSearchParams } from "react-router";
import { TaskReferencePill } from "@/components/task/task-pill";
import type { TaskDetails } from "@/lib/api";
import { withSelectedTask } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

export function TaskDialogParentTask({ task }: { task: TaskDetails }) {
  const [searchParams] = useSearchParams();
  const { parentTask } = task;
  if (parentTask === null) {
    return null;
  }
  return (
    <div className="flex min-w-0 shrink-0 items-center gap-1 text-sm @2xl:shrink">
      <Link
        to={{ search: withSelectedTask(searchParams, parentTask.id).toString() }}
        title={parentTask.title}
        className="flex min-w-0 items-center gap-2 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="sr-only">{m.label_parent_task()}</span>
        <TaskReferencePill task={parentTask} />
        {/* The actions of a narrow dialog leave no room for the title. */}
        <span className="hidden max-w-72 truncate @2xl:block">{parentTask.title}</span>
      </Link>
      <span className="text-muted-foreground @2xl:mr-1" aria-hidden>
        /
      </span>
    </div>
  );
}
