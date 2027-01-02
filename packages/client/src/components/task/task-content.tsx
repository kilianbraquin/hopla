import { useState } from "react";
import { TaskAwaitedTasks } from "@/components/task/task-awaited-tasks";
import { TaskDescription } from "@/components/task/task-description";
import { TaskLinkActivity } from "@/components/task/task-link-activity";
import { TaskLinks } from "@/components/task/task-links";
import { TaskProjectSelect } from "@/components/task/task-project-select";
import { TaskPropertyRow } from "@/components/task/task-property-row";
import { TaskSubtasks } from "@/components/task/task-subtasks";
import { TaskStatusSelect } from "@/components/task/task-status-select";
import { TaskTags } from "@/components/task/task-tags";
import { TaskTitle } from "@/components/task/task-title";
import { TaskWaitingForField } from "@/components/task/task-waiting-for-field";
import type { TaskDetails } from "@/lib/api";
import { useTags } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

function TaskProperties({ task }: { task: TaskDetails }) {
  const tags = useTags();
  return (
    <div className="py-2">
      <TaskPropertyRow label={m.label_status()}>
        <TaskStatusSelect task={task} />
      </TaskPropertyRow>
      {task.status === "WAITING" && (
        <TaskPropertyRow label={m.label_waiting_for()}>
          <TaskWaitingForField task={task} />
        </TaskPropertyRow>
      )}
      <TaskPropertyRow label={m.label_project()}>
        <TaskProjectSelect task={task} />
      </TaskPropertyRow>
      {tags.length > 0 && (
        <TaskPropertyRow label={m.label_tags()}>
          <TaskTags task={task} />
        </TaskPropertyRow>
      )}
    </div>
  );
}

export function TaskBody({ task }: { task: TaskDetails }) {
  const [isAddingLink, setIsAddingLink] = useState(false);
  const hasSubtasks = task.subtasks.length > 0;
  const awaitedTasks = task.waitingFor?.kind === "tasks" ? task.waitingFor.tasks : [];
  const followedLinksWithEvents =
    task.waitingFor?.kind === "linkActivity"
      ? task.waitingFor.links.filter(({ events }) => events.length > 0)
      : [];
  return (
    // The last row takes what the panel adds to the height, so that the description stays under
    // the title. What the task waits for and the description come before the panel in the
    // document, so that the focus goes from the title to them as the eye does in two columns: one
    // column shows them last.
    <div className="grid @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 px-4 pt-4 @md:px-6 @md:pt-6">
        <TaskTitle task={task} onLinkAdd={() => setIsAddingLink(true)} />
      </div>
      <div className="@container order-last flex min-w-0 flex-col gap-6 p-4 @md:px-6 @md:pb-6">
        {awaitedTasks.length > 0 && <TaskAwaitedTasks awaitedTasks={awaitedTasks} />}
        {followedLinksWithEvents.length > 0 && (
          <TaskLinkActivity followedLinks={followedLinksWithEvents} />
        )}
        <TaskDescription taskId={task.id} description={task.description} isFoldable={hasSubtasks} />
        {hasSubtasks && <TaskSubtasks task={task} />}
      </div>
      <div className="min-w-0 px-4 pt-5 @md:px-6 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:py-6 @4xl:pl-0">
        <div className="overflow-hidden rounded-xl border bg-card">
          <TaskProperties task={task} />
          <TaskLinks
            task={task}
            isAdding={isAddingLink}
            onStartAdding={() => setIsAddingLink(true)}
            onStopAdding={() => setIsAddingLink(false)}
          />
        </div>
      </div>
    </div>
  );
}
