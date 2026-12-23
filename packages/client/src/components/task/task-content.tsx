import { cn } from "cn";
import { type ReactNode, useState } from "react";
import { TaskDescription } from "@/components/task/task-description";
import { NewLink, TaskLinks } from "@/components/task/task-links";
import { PANEL_CARD_CLASS_NAME } from "@/components/task/task-panel-card";
import { TaskProjectSelect } from "@/components/task/task-project-select";
import { TaskPropertyAddButton } from "@/components/task/task-property-add-button";
import { TaskStatusSelect } from "@/components/task/task-status-select";
import { TaskTags } from "@/components/task/task-tags";
import { TaskTitle } from "@/components/task/task-title";
import type { TaskDetails } from "@/lib/api";
import { useSignalsMarkedSeen } from "@/lib/inbox";
import { useTags } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

function PropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start">
      <div className="flex h-8 items-center text-sm text-muted-foreground">{label}</div>
      <div className="flex min-h-8 min-w-0 items-center">{children}</div>
    </div>
  );
}

function TaskPropertiesCard({ task }: { task: TaskDetails }) {
  const tags = useTags();
  const [isAddingLink, setIsAddingLink] = useState(false);
  // The field stays open when a link is added from elsewhere, so that what is typed in it is not
  // lost.
  const hasLinkRow = task.links.length === 0 || isAddingLink;
  return (
    <div className={cn(PANEL_CARD_CLASS_NAME, "px-4 py-2")}>
      <PropertyRow label={m.label_status()}>
        <TaskStatusSelect task={task} />
      </PropertyRow>
      <PropertyRow label={m.label_project()}>
        <TaskProjectSelect task={task} />
      </PropertyRow>
      {tags.length > 0 && (
        <PropertyRow label={m.label_tags()}>
          <TaskTags task={task} />
        </PropertyRow>
      )}
      {hasLinkRow && (
        <PropertyRow label={m.label_links()}>
          {isAddingLink ? (
            // The field puts its icon and its text where the ones of the button are.
            <NewLink
              taskId={task.id}
              className="-mx-1.5 min-w-0 flex-1 gap-1.5 rounded-md px-1.5 py-1"
              onStopAdding={() => setIsAddingLink(false)}
            />
          ) : (
            <TaskPropertyAddButton onClick={() => setIsAddingLink(true)}>
              {m.link_add()}
            </TaskPropertyAddButton>
          )}
        </PropertyRow>
      )}
    </div>
  );
}

export function TaskBody({ task }: { task: TaskDetails }) {
  // Marked by the body, which the dialog always shows, rather than by what shows the signals:
  // showing a task is reading its signals.
  const signals = useSignalsMarkedSeen(task.id);
  return (
    // The last row takes what the panel adds to the height, so that the description stays under
    // the title. The description comes before the panel in the document, so that the focus goes
    // from the title to the description as the eye does in two columns: one column shows it last.
    <div className="grid @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 px-4 pt-4 @md:px-6 @md:pt-6">
        <TaskTitle taskId={task.id} title={task.title} />
      </div>
      <div className="@container order-last min-w-0 p-4 @md:px-6 @md:pb-6">
        <TaskDescription taskId={task.id} description={task.description} />
      </div>
      <div className="flex min-w-0 flex-col gap-3 px-4 pt-5 @md:px-6 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:py-6 @4xl:pl-0">
        <TaskPropertiesCard task={task} />
        <TaskLinks task={task} signals={signals} />
      </div>
    </div>
  );
}
