import { IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import { useState, type ReactNode } from "react";
import { SynchronizationIconButton } from "@/components/synchronization-button";
import { TaskDescription } from "@/components/task/task-description";
import { TaskLinks } from "@/components/task/task-links";
import { TaskProjectSelect } from "@/components/task/task-project-select";
import { TaskStatusSelect } from "@/components/task/task-status-select";
import { TaskTags } from "@/components/task/task-tags";
import { TaskTitle } from "@/components/task/task-title";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Signal, TaskDetails } from "@/lib/api";
import { useInbox, useSignalsMarkedSeen } from "@/lib/inbox";
import { useReadLinks } from "@/lib/links";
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

const CARD_CLASS_NAME = "rounded-xl border bg-card";
const CARD_CONTENT_CLASS_NAME = "px-4 py-2";

function TaskPropertiesCard({ task }: { task: TaskDetails }) {
  const tags = useTags();
  return (
    <div className={cn(CARD_CLASS_NAME, CARD_CONTENT_CLASS_NAME)}>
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
    </div>
  );
}

function AddLinkButton({ onClick }: { onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.link_add()}
          className="text-muted-foreground"
          onClick={onClick}
        >
          <IconPlus aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.link_add()}</TooltipContent>
    </Tooltip>
  );
}

function TaskLinksSection({ task, signals }: { task: TaskDetails; signals: Signal[] }) {
  const inbox = useInbox();
  const [isAddingLink, setIsAddingLink] = useState(false);
  const { jiraIssueLinks, githubPullRequestLinks } = useReadLinks(task.links);
  const hasReadLinks = jiraIssueLinks.length > 0 || githubPullRequestLinks.length > 0;
  // The synchronization reads the links of the active tasks alone.
  const hasSynchronizedLinks = task.archivedAt === null && hasReadLinks;
  const hasLinksOrNewLink = task.links.length > 0 || isAddingLink;
  return (
    <section className="flex min-w-0 flex-col gap-1">
      {/* The label starts where the content of the cards does, after their padding and their border.
          The buttons stand inside their ghost box: the header is closer to the edge on their side,
          which lines their icons up with that content too. */}
      <div className="flex h-8 items-center justify-between gap-2 pr-2 pl-4.25">
        <h2 className="text-sm text-muted-foreground">{m.label_links()}</h2>
        <div className="flex items-center">
          {inbox !== undefined && hasSynchronizedLinks && (
            <SynchronizationIconButton synchronization={inbox.synchronization} />
          )}
          <AddLinkButton onClick={() => setIsAddingLink(true)} />
        </div>
      </div>
      {hasLinksOrNewLink && (
        <div className={cn(CARD_CLASS_NAME, CARD_CONTENT_CLASS_NAME)}>
          <TaskLinks
            taskId={task.id}
            links={task.links}
            linkStatuses={task.linkStatuses}
            signals={signals}
            isAdding={isAddingLink}
            onStopAdding={() => setIsAddingLink(false)}
          />
        </div>
      )}
    </section>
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
        <TaskLinksSection task={task} signals={signals} />
      </div>
    </div>
  );
}
