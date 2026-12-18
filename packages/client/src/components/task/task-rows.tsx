import { LabelledStatusIcon } from "@/components/status-icon";
import { TaskContextMenu } from "@/components/task/task-context-menu";
import type { TaskSummary } from "@/lib/api";
import { withoutSelectedTask, withSelectedTask } from "@/lib/selected-task";
import { memo, type ReactNode, useState } from "react";
import { Link, useSearchParams } from "react-router";

// As tall as a line of the title, so that the icon stays on its first line.
const STATUS_ICON_CLASS_NAME = "h-5 items-center";

const TaskListItem = memo(function TaskListItem({
  task,
  viewSearch,
  hasMenuOpen,
  onMenuTarget,
  renderLineUnderTitle,
}: {
  task: TaskSummary;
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
        <LabelledStatusIcon status={task.status} className={STATUS_ICON_CLASS_NAME} />
        <span className="min-w-0 flex-1">
          <span className="block leading-5 wrap-break-word">
            <span className="mr-2">{task.title}</span>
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
