import { cn } from "cn";
import { TaskContextMenu } from "@/components/task/task-context-menu";
import { TaskReferencePillCopyButton } from "@/components/task/task-reference-pill";
import { TaskSignals } from "@/components/task/task-signals";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import type { Signal, SignaledTask, TaskSummary } from "@/lib/api";
import { findSignalsOfTask, findUnlistedSignaledSubtasks, useInbox } from "@/lib/inbox";
import {
  withoutSelectedTask,
  withSelectedTask,
  withTaskSelectedAmongSiblings,
} from "@/lib/selected-task";
import { STATUS_LABELS } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";
import { memo, type ReactNode, useState } from "react";
import { Link, useSearchParams } from "react-router";

const NO_LISTED_TASKS: ReadonlySet<number> = new Set();

const TaskRow = memo(function TaskRow({
  task,
  signals,
  signaledSubtasks,
  viewSearch,
  isSubtaskOfSelectedTask,
  hasMenuOpen,
  renderRowEnd,
}: {
  task: TaskSummary;
  signals: Signal[];
  signaledSubtasks: SignaledTask[];
  viewSearch: string;
  isSubtaskOfSelectedTask: boolean;
  hasMenuOpen: boolean;
  renderRowEnd?: (task: TaskSummary) => ReactNode;
}) {
  const viewSearchParams = new URLSearchParams(viewSearch);
  const selectedTaskSearchParams = isSubtaskOfSelectedTask
    ? withTaskSelectedAmongSiblings(viewSearchParams, task.id)
    : withSelectedTask(viewSearchParams, task.id);

  const isSignaled = signals.length > 0 || signaledSubtasks.length > 0;

  return (
    <div
      data-state={hasMenuOpen ? "open" : undefined}
      className="relative -mx-2 flex items-start gap-3 rounded-md px-2 py-1.5 text-sm transition-colors duration-100 hover:bg-muted/50 data-[state=open]:bg-muted"
    >
      {/* The area of the pill that reacts to a click is as tall as a row of one line, which the pill is not. */}
      <TaskReferencePillCopyButton
        task={task}
        className="relative z-10 before:absolute before:inset-x-0 before:-inset-y-1.5"
      />
      {/* The link covers the row, under the pill: a button inside a link would not be valid. */}
      <Link
        to={{ search: selectedTaskSearchParams.toString() }}
        className="min-w-0 flex-1 outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
      >
        <span className="sr-only">{STATUS_LABELS[task.status]}</span>
        <span className="block leading-5 wrap-break-word">
          {/* Medium rather than semibold, which is wider and wraps sooner on a narrow screen. */}
          <span
            className={cn(
              "mr-2",
              isSignaled && "font-medium",
              task.status === "CANCELED" && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </span>
          <TaskSubtaskProgress subtaskProgress={task.subtaskProgress} className="mr-2" />
          {task.tags.map((tag) => (
            <span
              key={tag.id}
              className="mr-1 inline-block rounded-full border px-1.5 text-[11px] leading-4 text-muted-foreground"
            >
              {tag.name}
            </span>
          ))}
        </span>
        {isSignaled && <TaskSignals signals={signals} signaledSubtasks={signaledSubtasks} />}
      </Link>
      {renderRowEnd?.(task)}
    </div>
  );
});

type TopLevelRow = { task: TaskSummary; nestedSubtasks: TaskSummary[] };

// The backend lists a grouped subtask right after its parent task: reading the tasks in that order
// keeps the rows in the one the dialog goes through.
function nestSubtasks(tasks: TaskSummary[]): TopLevelRow[] {
  const topLevelRows: TopLevelRow[] = [];
  for (const task of tasks) {
    const lastRow = topLevelRows.at(-1);
    if (lastRow !== undefined && task.parentTask?.id === lastRow.task.id) {
      lastRow.nestedSubtasks.push(task);
    } else {
      topLevelRows.push({ task, nestedSubtasks: [] });
    }
  }
  return topLevelRows;
}

const TREE_LINE_CLASS_NAME = "pointer-events-none absolute left-3 border-l border-ring";

// Starts under the pill of the parent task, whose translucent background would let the line show.
function TreeTrunk() {
  return <span className={cn(TREE_LINE_CLASS_NAME, "top-6.5 bottom-0")} aria-hidden />;
}

function TreeBranch({ isLast }: { isLast: boolean }) {
  return (
    <>
      <span
        className={cn(TREE_LINE_CLASS_NAME, "top-0 h-4 w-4 rounded-bl-lg border-b")}
        aria-hidden
      />
      {!isLast && <span className={cn(TREE_LINE_CLASS_NAME, "inset-y-0")} aria-hidden />}
    </>
  );
}

export function TaskRows({
  tasks,
  listedTaskIds = NO_LISTED_TASKS,
  areSubtasksGrouped = false,
  areSubtasksOfSelectedTask = false,
  renderRowEnd,
}: {
  tasks: TaskSummary[];
  // Tells the subtasks with a row of their own: rows without a parent task have none to tell.
  listedTaskIds?: ReadonlySet<number>;
  areSubtasksGrouped?: boolean;
  areSubtasksOfSelectedTask?: boolean;
  renderRowEnd?: (task: TaskSummary) => ReactNode;
}) {
  const [targetTask, setTargetTask] = useState<TaskSummary>();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const listedTargetTask = tasks.find((task) => task.id === targetTask?.id);
  // The menu still shows its task while it closes, once the rows no longer hold it.
  if (listedTargetTask !== undefined && listedTargetTask !== targetTask) {
    setTargetTask(listedTargetTask);
  }
  // An action of the menu can take its task out of the rows, as removing the tag of the page does.
  if (isMenuOpen && listedTargetTask === undefined) {
    setIsMenuOpen(false);
  }
  // Without Jira and GitHub, or until the inbox loads, no task is signaled.
  const inbox = useInbox();
  const [searchParams] = useSearchParams();
  // Without the selected task, the search of the view stays the same while a task is selected, and so do the rows.
  const viewSearch = withoutSelectedTask(searchParams).toString();

  const topLevelRows = areSubtasksGrouped
    ? nestSubtasks(tasks)
    : tasks.map((task) => ({ task, nestedSubtasks: [] }));

  function renderRow(task: TaskSummary) {
    return (
      <TaskRow
        task={task}
        signals={findSignalsOfTask(inbox, task.id)}
        signaledSubtasks={findUnlistedSignaledSubtasks(inbox, task, listedTaskIds)}
        viewSearch={viewSearch}
        isSubtaskOfSelectedTask={areSubtasksOfSelectedTask}
        hasMenuOpen={isMenuOpen && task.id === targetTask?.id}
        renderRowEnd={renderRowEnd}
      />
    );
  }

  // Goes on what holds a row rather than on the row, which leaves out the lines of the tree: the menu
  // opens there too, and would show the task it was last opened on.
  function getMenuTargetingHandlers(task: TaskSummary) {
    function targetMenu() {
      setTargetTask(task);
    }
    // A touch screen opens the menu from a long press, which sends no contextmenu event.
    return { onContextMenu: targetMenu, onPointerDown: targetMenu };
  }

  return (
    <TaskContextMenu targetTask={targetTask} open={isMenuOpen} onOpenChange={setIsMenuOpen}>
      <div role="list">
        {topLevelRows.map(({ task, nestedSubtasks }) => {
          const hasNestedSubtasks = nestedSubtasks.length > 0;
          return (
            <div key={task.id} role="listitem">
              <div className="relative" {...getMenuTargetingHandlers(task)}>
                {renderRow(task)}
                {hasNestedSubtasks && <TreeTrunk />}
              </div>
              {hasNestedSubtasks && (
                <div role="list" aria-label={m.label_subtasks()}>
                  {nestedSubtasks.map((subtask) => (
                    <div
                      key={subtask.id}
                      role="listitem"
                      className="relative pl-8"
                      {...getMenuTargetingHandlers(subtask)}
                    >
                      <TreeBranch isLast={subtask === nestedSubtasks.at(-1)} />
                      {renderRow(subtask)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </TaskContextMenu>
  );
}
