import { IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import { useState, type ReactNode } from "react";
import { SynchronizationButton } from "@/components/synchronization-button";
import { TaskDescription } from "@/components/task/task-description";
import { TaskLinks } from "@/components/task/task-links";
import { TaskProjectSelect } from "@/components/task/task-project-select";
import { TaskStatusSelect } from "@/components/task/task-status-select";
import { TaskTags } from "@/components/task/task-tags";
import { TaskTitle } from "@/components/task/task-title";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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

const CARD_CLASS_NAME = "rounded-xl border bg-card";
const CARD_CONTENT_CLASS_NAME = "px-4 py-2";

type TaskBodyProps = { task: TaskDetails; signals: Signal[] };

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

function TaskLinksCard({ task, signals }: TaskBodyProps) {
  const inbox = useInbox();
  const [isAddingLink, setIsAddingLink] = useState(false);
  const { jiraIssueLinks, githubPullRequestLinks } = useReadLinks(task.links);
  const hasReadLinks = jiraIssueLinks.length > 0 || githubPullRequestLinks.length > 0;
  // The synchronization reads the links of the active tasks alone.
  const hasSynchronizedLinks = task.archivedAt === null && hasReadLinks;
  const hasLinksOrNewLink = task.links.length > 0 || isAddingLink;
  return (
    <div className={CARD_CLASS_NAME}>
      {/* The buttons stand inside their ghost box: the header is closer to the edge on their side,
          which lines their icons up with the content of the card. */}
      <div
        className={cn(
          "flex h-10 items-center justify-between gap-2 pr-2 pl-4",
          hasLinksOrNewLink && "border-b",
        )}
      >
        <h2 className="text-sm font-medium">{m.label_links()}</h2>
        <div className="flex items-center">
          {inbox !== undefined && hasSynchronizedLinks && (
            <SynchronizationButton synchronization={inbox.synchronization} />
          )}
          <AddLinkButton onClick={() => setIsAddingLink(true)} />
        </div>
      </div>
      {hasLinksOrNewLink && (
        <div className={CARD_CONTENT_CLASS_NAME}>
          <TaskLinks
            taskId={task.id}
            links={task.links}
            linkStatuses={task.linkStatuses}
            signals={signals}
            isAdding={isAddingLink}
            onIsAddingChange={setIsAddingLink}
          />
        </div>
      )}
    </div>
  );
}

export function TaskBody({ task, signals }: TaskBodyProps) {
  return (
    // The last row takes what the panel adds to the height, so that the description stays under
    // the title.
    <div className="grid @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 px-4 pt-4 @md:px-6 @md:pt-6">
        <TaskTitle taskId={task.id} title={task.title} />
      </div>
      <div className="flex min-w-0 flex-col gap-3 px-4 pt-5 @md:px-6 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:py-6 @4xl:pl-0">
        <TaskPropertiesCard task={task} />
        <TaskLinksCard task={task} signals={signals} />
      </div>
      <div className="@container min-w-0 p-4 @md:px-6 @md:pb-6">
        <TaskDescription taskId={task.id} description={task.description} />
      </div>
    </div>
  );
}
