import { IconFilterOff } from "@tabler/icons-react";
import { hashKey, keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { useState, type ReactNode } from "react";
import { PageColumn } from "@/components/layout/page";
import { PageActions, PageHeader } from "@/components/layout/page-header";
import { ProjectIcon } from "@/components/project-icon";
import { SelectedTaskDialog } from "@/components/task/task-dialog";
import { TaskFilterChips } from "@/components/task/task-filter-chips";
import { TaskFilterMenu } from "@/components/task/task-filter-menu";
import { TaskDialogNavigation } from "@/components/task/task-dialog-navigation";
import {
  groupTasksByProject,
  type TaskGroup,
  TaskProjectGroups,
} from "@/components/task/task-project-groups";
import { TaskSortingMenu } from "@/components/task/task-sorting-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  fetchTasks,
  NotFoundError,
  type Project,
  type Settings,
  type TaskFilters,
  type TaskListQuery,
  type TaskSummary,
} from "@/lib/api";
import { formatDay } from "@/lib/format";
import { projectsQueryOptions } from "@/lib/projects";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import type { TaskDisplayView, TaskListView, TaskSorting } from "@/lib/task-display";
import { TASKS_PAGE } from "@/lib/tasks-page";
import {
  hasViewFilters,
  toTaskListQuery,
  useViewFilterControls,
  type ViewFilters,
} from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

function EmptyTaskList({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function renderArchivingDateAndProject(task: TaskSummary) {
  if (task.archivedAt === null) {
    throw new Error(`Task ${task.id} has no archiving date`);
  }
  return (
    <span className="flex h-5 min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3 [&>svg]:shrink-0">
      <time dateTime={task.archivedAt} className="shrink-0 tabular-nums">
        {formatDay(task.archivedAt)}
      </time>
      {task.project !== null && (
        <>
          <span aria-hidden>·</span>
          <ProjectIcon project={task.project} />
          <span className="min-w-0 truncate">{task.project.name}</span>
        </>
      )}
    </span>
  );
}

const TASK_COUNT_PER_PAGE = 100;

function TaskRowsEnd({ onReached }: { onReached: () => void }) {
  function observeEnd(end: HTMLDivElement) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        onReached();
      }
    });
    observer.observe(end);
    return () => observer.disconnect();
  }

  return <div ref={observeEnd} className="h-px" aria-hidden />;
}

function ViewTaskRows({
  view,
  tasks,
  taskGroups,
  error,
  viewFilters,
  emptyView,
  onRowsEndReached,
}: {
  view: TaskListView;
  tasks: TaskSummary[] | undefined;
  taskGroups: TaskGroup[] | undefined;
  error: Error | null;
  viewFilters: ViewFilters | undefined;
  emptyView: ReactNode;
  onRowsEndReached: (() => void) | undefined;
}) {
  if (error instanceof NotFoundError) {
    return <p className="text-muted-foreground">{m.project_not_found()}</p>;
  }
  if (error !== null) {
    return <p className="text-destructive">{m.tasks_load_failed()}</p>;
  }
  if (tasks === undefined || viewFilters === undefined) {
    return null;
  }
  // The tasks tell an empty view, not their groups: a task has none until its project is read.
  if (tasks.length === 0) {
    return hasViewFilters(viewFilters) ? (
      <EmptyTaskList
        icon={<IconFilterOff aria-hidden />}
        title={m.task_list_no_match_title()}
        description={m.task_list_no_match_description()}
      />
    ) : (
      emptyView
    );
  }
  if (taskGroups === undefined) {
    return null;
  }
  if (view === "archive") {
    return (
      <>
        <TaskProjectGroups
          taskGroups={taskGroups}
          renderLineUnderTitle={renderArchivingDateAndProject}
        />
        {onRowsEndReached !== undefined && <TaskRowsEnd onReached={onRowsEndReached} />}
      </>
    );
  }
  return <TaskProjectGroups taskGroups={taskGroups} />;
}

// The rows of the page of a project share their project, and the Archive page lists its tasks in
// one run, so each of its rows names its project: both show them in a group without header.
function groupViewTasks(
  view: TaskListView,
  shownTasks: TaskSummary[],
  projects: Project[] | undefined,
): TaskGroup[] | undefined {
  if (view === "project" || view === "archive") {
    return shownTasks.length === 0 ? [] : [{ headerProject: null, tasks: shownTasks }];
  }
  return projects === undefined ? undefined : groupTasksByProject(shownTasks, projects);
}

function ViewTasks({
  view,
  filters,
  sorting,
  viewFilters,
  emptyView,
}: {
  view: TaskListView;
  filters: TaskFilters;
  sorting: TaskListQuery["sorting"];
  viewFilters: ViewFilters | undefined;
  emptyView: ReactNode;
}) {
  // The Archive page alone lists tasks that pile up, so it shows them a page at a time.
  const isPaginated = view === "archive";
  const [shownTaskCount, setShownTaskCount] = useState(TASK_COUNT_PER_PAGE);
  const taskListQuery =
    sorting === undefined || viewFilters === undefined
      ? undefined
      : {
          ...filters,
          ...toTaskListQuery(viewFilters),
          sorting,
          // One task more than the shown ones tells whether the view has more of them.
          limit: isPaginated ? shownTaskCount + 1 : undefined,
        };
  const { data: tasks, error } = useQuery({
    queryKey: ["tasks", taskListQuery],
    queryFn: taskListQuery === undefined ? skipToken : () => fetchTasks(taskListQuery),
    placeholderData: keepPreviousData,
  });
  const { data: projects } = useQuery(projectsQueryOptions);

  const shownTasks = isPaginated ? tasks?.slice(0, shownTaskCount) : tasks;
  const hasMoreTasks = isPaginated && tasks !== undefined && tasks.length > shownTaskCount;
  const showMoreTasks = hasMoreTasks
    ? () => setShownTaskCount(shownTaskCount + TASK_COUNT_PER_PAGE)
    : undefined;
  const taskGroups =
    shownTasks === undefined ? undefined : groupViewTasks(view, shownTasks, projects);
  const listedTaskIds = taskGroups?.flatMap((group) => group.tasks).map((task) => task.id);

  return (
    <>
      <ViewTaskRows
        view={view}
        tasks={shownTasks}
        taskGroups={taskGroups}
        error={error}
        viewFilters={viewFilters}
        emptyView={emptyView}
        onRowsEndReached={showMoreTasks}
      />
      {/* The dialog stays while the rows give way to an empty state, as when its task was the last one of the view. */}
      <SelectedTaskDialog
        renderNavigation={(selectedTaskId) => (
          <TaskDialogNavigation
            selectedTaskId={selectedTaskId}
            listedTaskIds={listedTaskIds}
            onLastListedTaskReached={showMoreTasks}
          />
        )}
      />
    </>
  );
}

function ViewSortingMenu({
  view,
  taskDisplays,
}: {
  view: TaskDisplayView;
  taskDisplays: Settings["taskDisplays"];
}) {
  const updateSettings = useUpdateSettings();

  function changeSorting(selectedSorting: TaskSorting) {
    updateSettings.mutate({
      taskDisplays: {
        ...taskDisplays,
        [view]: { ...taskDisplays[view], sorting: selectedSorting },
      },
    });
  }

  return <TaskSortingMenu sorting={taskDisplays[view].sorting} onSortingChange={changeSorting} />;
}

export function TaskList({
  view,
  filters,
  title,
  description,
  headerActions,
  guide,
}: {
  view: TaskListView;
  filters: TaskFilters;
  title: ReactNode;
  description?: ReactNode;
  headerActions?: ReactNode;
  guide?: ReactNode;
}) {
  const taskDisplays = useSettings()?.taskDisplays;
  const filterControls = useViewFilterControls(filters);
  // A guide tells how the tasks get here, which is what an empty view would say under it.
  const emptyView =
    guide === undefined ? (
      <EmptyTaskList
        icon={TASKS_PAGE.icon}
        title={m.task_list_empty_title()}
        description={
          view === "archive" ? m.archive_empty_description() : m.task_list_empty_description()
        }
      />
    ) : null;

  return (
    <PageColumn>
      <div className="mb-6 flex flex-col gap-3">
        {/* The rows stand closer to a description than to a header or to the chips. */}
        <div className={cn("flex flex-col gap-2", description !== undefined && "last:-mb-2")}>
          <PageHeader>
            {title}
            <PageActions>
              {headerActions}
              {filterControls !== undefined && <TaskFilterMenu controls={filterControls} />}
              {view !== "archive" && taskDisplays !== undefined && (
                <ViewSortingMenu view={view} taskDisplays={taskDisplays} />
              )}
            </PageActions>
          </PageHeader>
          {description}
        </div>
        {filterControls !== undefined && <TaskFilterChips controls={filterControls} />}
      </div>
      {guide !== undefined && <div className="mb-6">{guide}</div>}
      {/* The rows of a view stay while it loads other view filters, another sorting or more tasks: a key per view keeps them from staying under another view. */}
      <ViewTasks
        key={hashKey([filters])}
        view={view}
        filters={filters}
        sorting={view === "archive" ? "archivingDate" : taskDisplays?.[view].sorting}
        viewFilters={filterControls?.viewFilters}
        emptyView={emptyView}
      />
    </PageColumn>
  );
}
