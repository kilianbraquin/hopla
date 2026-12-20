import { useState, type ReactNode } from "react";
import { SynchronizationButton } from "@/components/synchronization-button";
import { TaskDescription } from "@/components/task/task-description";
import { TaskLinks } from "@/components/task/task-links";
import { TaskProjectSelect } from "@/components/task/task-project-select";
import { TaskPropertyAddButton } from "@/components/task/task-property-add-button";
import { TaskStatusSelect } from "@/components/task/task-status-select";
import { TaskTags } from "@/components/task/task-tags";
import { TaskTitle } from "@/components/task/task-title";
import type { Signal, TaskDetails } from "@/lib/api";
import { useInbox } from "@/lib/inbox";
import { useReadLinks } from "@/lib/links";
import { useTags } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

function PropertyLabel({ children }: { children: string }) {
  return <div className="flex h-8 items-center text-sm text-muted-foreground">{children}</div>;
}

function PropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start">
      <PropertyLabel>{label}</PropertyLabel>
      <div className="flex min-h-8 min-w-0 items-center">{children}</div>
    </div>
  );
}

type TaskBodyProps = { task: TaskDetails; signals: Signal[] };

function TaskProperties({ task, signals }: TaskBodyProps) {
  const tags = useTags();
  const inbox = useInbox();
  const [isAddingLink, setIsAddingLink] = useState(false);
  const hasLinks = task.links.length > 0;
  const { jiraIssueLinks, githubPullRequestLinks } = useReadLinks(task.links);
  const hasReadLinks = jiraIssueLinks.length > 0 || githubPullRequestLinks.length > 0;
  // The synchronization reads the links of the active tasks alone.
  const hasSynchronizedLinks = task.archivedAt === null && hasReadLinks;
  return (
    <>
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
      {hasLinks || isAddingLink ? (
        <div className="-mx-4 mt-2 border-t px-4 pt-2">
          <div className="flex items-center justify-between gap-2">
            <PropertyLabel>{m.label_links()}</PropertyLabel>
            {inbox !== undefined && hasSynchronizedLinks && (
              <SynchronizationButton synchronization={inbox.synchronization} className="-mr-2" />
            )}
          </div>
          <TaskLinks
            taskId={task.id}
            links={task.links}
            linkStatuses={task.linkStatuses}
            signals={signals}
            isAdding={isAddingLink}
            onIsAddingChange={setIsAddingLink}
          />
        </div>
      ) : (
        <PropertyRow label={m.label_links()}>
          <TaskPropertyAddButton onClick={() => setIsAddingLink(true)}>
            {m.link_add()}
          </TaskPropertyAddButton>
        </PropertyRow>
      )}
    </>
  );
}

export function TaskBody({ task, signals }: TaskBodyProps) {
  return (
    <>
      <div className="flex min-w-0">
        <TaskTitle taskId={task.id} title={task.title} />
      </div>
      <div className="mt-5 rounded-xl border bg-card px-4 py-2">
        <TaskProperties task={task} signals={signals} />
      </div>
      <div className="mt-4 @container">
        <TaskDescription taskId={task.id} description={task.description} />
      </div>
    </>
  );
}

export function TwoColumnTaskBody({ task, signals }: TaskBodyProps) {
  return (
    // As tall as what scrolls it, so that the column of the properties reaches its bottom.
    <div className="grid min-h-full grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 p-6">
        <div className="flex min-w-0">
          <TaskTitle taskId={task.id} title={task.title} />
        </div>
        <div className="mt-4 @container">
          <TaskDescription taskId={task.id} description={task.description} />
        </div>
      </div>
      {/* A property is as tall as a line of the title: the same padding above both centers the
          first property on the first line of the title. */}
      <div className="border-l bg-card px-4 py-6">
        <TaskProperties task={task} signals={signals} />
      </div>
    </div>
  );
}
