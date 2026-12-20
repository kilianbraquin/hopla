import { cn } from "cn";
import { LabelledStatusIcon } from "@/components/status-icon";
import { TaskContextMenu } from "@/components/task/task-context-menu";
import type { Signal, TaskSummary } from "@/lib/api";
import { findSignalsOfTask, useInbox } from "@/lib/inbox";
import { LINK_SERVICES } from "@/lib/link-services";
import { withoutSelectedTask, withSelectedTask } from "@/lib/selected-task";
import { describeSignal } from "@/lib/signals";
import { memo, type ReactNode, useState } from "react";
import { Link, useSearchParams } from "react-router";

// As tall as a line of the title, so that the status icon stays on its first line.
const FIRST_LINE_CLASS_NAME = "h-5 items-center";

function describeSignalWithJiraLogo(signal: Signal) {
  const description = describeSignal(signal);
  if (signal.kind === "status" && signal.value.service === "jira") {
    // The logo of Jira, not the icon of the category of the status: its circle reads as the
    // status of a task next to the one of the row, and the label already names the status.
    return {
      ...description,
      className: LINK_SERVICES.jira.iconClassName,
      Icon: LINK_SERVICES.jira.Icon,
    };
  }
  return description;
}

function TaskSignals({ signals }: { signals: Signal[] }) {
  return (
    <span className="flex min-w-0 flex-wrap gap-x-4 text-xs text-muted-foreground">
      {signals.map((signal) => {
        const { label, className, Icon } = describeSignalWithJiraLogo(signal);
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
