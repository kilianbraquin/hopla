import { IconChevronRight } from "@tabler/icons-react";
import { Link, useSearchParams } from "react-router";
import { TaskReferencePill } from "@/components/task/task-reference-pill";
import type { TaskDetails } from "@/lib/api";
import { withSelectedTask } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

export function TaskDialogParentTask({
  parentTask,
}: {
  parentTask: NonNullable<TaskDetails["parentTask"]>;
}) {
  const [searchParams] = useSearchParams();
  return (
    // The actions of a narrow dialog leave no room for the title.
    <div className="hidden min-w-0 items-center gap-2 text-sm @2xl:flex">
      <Link
        to={{ search: withSelectedTask(searchParams, parentTask.id).toString() }}
        title={parentTask.title}
        className="flex min-w-0 items-center gap-2 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="sr-only">{m.label_parent_task()}</span>
        <TaskReferencePill task={parentTask} />
        <span className="max-w-72 truncate">{parentTask.title}</span>
      </Link>
      <IconChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </div>
  );
}
