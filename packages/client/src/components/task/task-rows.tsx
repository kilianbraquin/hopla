import { IconMessageCircle } from "@tabler/icons-react";
import { cn } from "cn";
import { LabelledStatusIcon } from "@/components/status-icon";
import { TaskContextMenu } from "@/components/task/task-context-menu";
import type { GithubPullRequest, Signal, TaskSummary } from "@/lib/api";
import { describeGithubChecks } from "@/lib/github-pull-requests";
import { findSignalsOfTask, useInbox } from "@/lib/inbox";
import { LINK_SERVICES } from "@/lib/link-services";
import { describeLinkStatus, type LinkStatus } from "@/lib/link-statuses";
import { withoutSelectedTask, withSelectedTask } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";
import { memo, type ReactNode, useState } from "react";
import { Link, useSearchParams } from "react-router";

// As tall as a line of the title, so that the status icon stays on its first line.
const FIRST_LINE_CLASS_NAME = "h-5 items-center";

const GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS: Record<GithubPullRequest["status"], string> = {
  draft: m.signal_pull_request_draft(),
  reviewNeeded: m.signal_pull_request_review_needed(),
  changesRequested: m.signal_pull_request_changes_requested(),
  approved: m.signal_pull_request_approved(),
  merged: m.signal_pull_request_merged(),
  closed: m.signal_pull_request_closed(),
};

type LinkComments = Extract<Signal, { kind: "comments" }>["value"];

const COMMENTS_SIGNAL_LABELS: Record<LinkComments["service"], string> = {
  github: m.signal_pull_request_comment(),
  jira: m.signal_jira_comment(),
};

function describeStatusSignal(status: LinkStatus) {
  switch (status.service) {
    case "github":
      return {
        ...describeLinkStatus(status),
        label: GITHUB_PULL_REQUEST_STATUS_SIGNAL_LABELS[status.status],
      };
    case "jira":
      // The logo of Jira, not the icon of the category of the status: its circle reads as the
      // status of a task next to the one of the row, and the label already names the status.
      return {
        label: m.signal_jira_status({ status: status.name }),
        className: LINK_SERVICES.jira.iconClassName,
        Icon: LINK_SERVICES.jira.Icon,
      };
  }
}

// The label of a signal tells what is new, where the one of a status names the state of its link.
function describeSignal(signal: Signal) {
  switch (signal.kind) {
    case "status":
      return describeStatusSignal(signal.value);
    case "comments":
      return {
        label: COMMENTS_SIGNAL_LABELS[signal.value.service],
        className: "text-muted-foreground",
        Icon: IconMessageCircle,
      };
    case "checks":
      return describeGithubChecks(signal.value.state);
  }
}

function TaskSignals({ signals }: { signals: Signal[] }) {
  return (
    <span className="flex min-w-0 flex-wrap gap-x-4 text-xs text-muted-foreground">
      {signals.map((signal) => {
        const { label, className, Icon } = describeSignal(signal);
        return (
          <span
            key={`${signal.linkId}-${signal.kind}`}
            className="flex h-5 min-w-0 items-center gap-1.5"
          >
            <Icon className={cn("size-3.5 shrink-0", className)} aria-hidden />
            {/* A project of Jira names its own statuses, which can be longer than the row. */}
            <span className="truncate">{label}</span>
          </span>
        );
      })}
    </span>
  );
}

const TaskListItem = memo(function TaskListItem({
  task,
  signals,
  viewSearch,
  hasMenuOpen,
  onMenuTarget,
  renderLineUnderTitle,
}: {
  task: TaskSummary;
  signals: Signal[];
  viewSearch: string;
  hasMenuOpen: boolean;
  onMenuTarget: (taskId: number) => void;
  renderLineUnderTitle?: (task: TaskSummary) => ReactNode;
}) {
  const selectedTaskSearch = withSelectedTask(new URLSearchParams(viewSearch), task.id).toString();

  function targetMenu() {
    onMenuTarget(task.id);
  }

  return (
    // A touch screen opens the menu from a long press, which sends no contextmenu event.
    <div role="listitem" className="-mx-2" onContextMenu={targetMenu} onPointerDown={targetMenu}>
      <Link
        to={{ search: selectedTaskSearch }}
        data-state={hasMenuOpen ? "open" : undefined}
        className="flex items-start gap-3 rounded-md px-2 py-1.5 text-sm outline-none transition-colors duration-100 hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted"
      >
        <LabelledStatusIcon status={task.status} className={FIRST_LINE_CLASS_NAME} />
        <span className="min-w-0 flex-1">
          <span className="block leading-5 wrap-break-word">
            <span className={cn("mr-2", signals.length > 0 && "font-medium")}>{task.title}</span>
            {task.tags.map((tag) => (
              <span
                key={tag.id}
                className="mr-1 inline-block rounded-full border px-1.5 text-[11px] leading-4 text-muted-foreground"
              >
                {tag.name}
              </span>
            ))}
          </span>
          {renderLineUnderTitle?.(task)}
          {signals.length > 0 && <TaskSignals signals={signals} />}
        </span>
      </Link>
    </div>
  );
});

export function TaskRows({
  tasks,
  renderLineUnderTitle,
}: {
  tasks: TaskSummary[];
  renderLineUnderTitle?: (task: TaskSummary) => ReactNode;
}) {
  const [targetTaskId, setTargetTaskId] = useState<number | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const targetTask = tasks.find((task) => task.id === targetTaskId);
  // Without Jira and GitHub, or until the inbox loads, no task is signaled.
  const inbox = useInbox();
  const [searchParams] = useSearchParams();
  // Without the selected task, the search of the view stays the same while a task is selected, and so do the rows.
  const viewSearch = withoutSelectedTask(searchParams).toString();

  return (
    <TaskContextMenu targetTask={targetTask} onOpenChange={setIsMenuOpen}>
      <div role="list">
        {tasks.map((task) => (
          <TaskListItem
            key={task.id}
            task={task}
            signals={findSignalsOfTask(inbox, task.id)}
            viewSearch={viewSearch}
            hasMenuOpen={isMenuOpen && task.id === targetTaskId}
            onMenuTarget={setTargetTaskId}
            renderLineUnderTitle={renderLineUnderTitle}
          />
        ))}
      </div>
    </TaskContextMenu>
  );
}
