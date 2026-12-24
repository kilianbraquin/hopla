import { IconFilterOff, IconSearchOff } from "@tabler/icons-react";
import { hashKey, keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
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
import { TaskSearchField } from "@/components/task/task-search-field";
import { TaskSortingMenu } from "@/components/task/task-sorting-menu";
import type { ActiveTaskStatus } from "@/components/task/task-status-controls";
import { TaskStatusFilter } from "@/components/task/task-status-filter";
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
  LAST_RANKED_ACTIVE_STATUS,
  toTaskListQuery,
  useListedStatuses,
  useViewFilterControls,
  useViewQuery,
} from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

function EmptyTaskList({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description !== undefined && <EmptyDescription>{description}</EmptyDescription>}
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

const EMPTY_VIEW_DESCRIPTIONS: Record<TaskDisplayView, string> = {
  tasks: m.task_list_empty_description(),
  project: m.project_empty_description(),
  tag: m.tag_empty_description(),
};

const NO_LISTED_TASK_TITLES: Record<
  Exclude<ActiveTaskStatus, typeof LAST_RANKED_ACTIVE_STATUS>,
  string
> = {
  IN_PROGRESS: m.task_list_none_in_progress(),
  TODO: m.task_list_none_in_progress_or_todo(),
};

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
  emptyView,
  onRowsEndReached,
}: {
  view: TaskListView;
  tasks: TaskSummary[] | undefined;
  taskGroups: TaskGroup[] | undefined;
  error: Error | null;
  emptyView: ReactNode;
  onRowsEndReached: (() => void) | undefined;
}) {
  if (error instanceof NotFoundError) {
    return <p className="text-muted-foreground">{m.project_not_found()}</p>;
  }
  if (error !== null) {
    return <p className="text-destructive">{m.tasks_load_failed()}</p>;
  }
  if (tasks === undefined) {
    return null;
  }
  // The tasks tell an empty view, not their groups: a task has none until its project is read.
  if (tasks.length === 0) {
    return emptyView;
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
  taskListQuery,
  emptyView,
}: {
  view: TaskListView;
  taskListQuery: TaskListQuery | undefined;
  emptyView: ReactNode;
}) {
  // The Archive page alone lists tasks that pile up, so it shows them a page at a time.
  const isPaginated = view === "archive";
  const [shownTaskCount, setShownTaskCount] = useState(TASK_COUNT_PER_PAGE);
  const limitedTaskListQuery =
    taskListQuery === undefined
      ? undefined
      : {
          ...taskListQuery,
          // One task more than the shown ones tells whether the view has more of them.
          limit: isPaginated ? shownTaskCount + 1 : undefined,
        };
  const {
    data: tasks,
    error,
    isPlaceholderData,
  } = useQuery({
    queryKey: ["tasks", limitedTaskListQuery],
    queryFn:
      limitedTaskListQuery === undefined ? skipToken : () => fetchTasks(limitedTaskListQuery),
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
        // The previous tasks do not tell whether the view that loads is empty.
        emptyView={isPlaceholderData ? null : emptyView}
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
}: {
  view: TaskDisplayView;
  filters: TaskFilters & { archived: false };
  title: ReactNode;
}) {
  const taskDisplays = useSettings()?.taskDisplays;
  const { selectedStatus, listedStatuses, onSelectedStatusChange } = useListedStatuses();

  function renderStatusFilter(className: string) {
    return (
      <TaskStatusFilter
        selectedStatus={selectedStatus}
        listedStatuses={listedStatuses}
        onSelectedStatusChange={onSelectedStatusChange}
        className={className}
      />
    );
  }

  function renderEmptyView() {
    if (selectedStatus !== LAST_RANKED_ACTIVE_STATUS) {
      return (
        <EmptyTaskList
          icon={<IconFilterOff aria-hidden />}
          title={NO_LISTED_TASK_TITLES[selectedStatus]}
        />
      );
    }
    return (
      <EmptyTaskList
        icon={TASKS_PAGE.icon}
        title={m.task_list_empty_title()}
        description={EMPTY_VIEW_DESCRIPTIONS[view]}
      />
    );
  }

  return (
    <PageColumn>
      <div className="mb-6 flex flex-col gap-4">
        <PageHeader>
          {title}
          <PageActions>
            {renderStatusFilter("ml-4 @max-2xl/page-column:hidden")}
            {taskDisplays !== undefined && (
              <ViewSortingMenu view={view} taskDisplays={taskDisplays} />
            )}
          </PageActions>
        </PageHeader>
        {/* Next to the title of a narrow column, the filter would leave no room for the name of a project. */}
        {renderStatusFilter("w-full @2xl/page-column:hidden")}
      </div>
      {/* The rows of a view stay while it lists other statuses or loads another sorting: a key per view keeps them from staying under another view. */}
      <ViewTasks
        key={hashKey([filters])}
        view={view}
        taskListQuery={
          taskDisplays === undefined
            ? undefined
            : {
                ...filters,
                anyOfStatuses: listedStatuses,
                sorting: taskDisplays[view].sorting,
              }
        }
        emptyView={renderEmptyView()}
      />
    </PageColumn>
  );
}

export function ArchivedTaskList({ title }: { title: ReactNode }) {
  const filterControls = useViewFilterControls();
  const { query, onQueryChange } = useViewQuery();
  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery !== "";
  const isFiltered = filterControls !== undefined && hasViewFilters(filterControls.viewFilters);

  function renderEmptyView() {
    if (isSearching) {
      return (
        <EmptyTaskList
          icon={<IconSearchOff aria-hidden />}
          title={m.task_list_no_match_title()}
          description={
            isFiltered
              ? m.task_list_no_match_search_and_filter_description()
              : m.task_list_no_match_search_description()
          }
        />
      );
    }
    if (isFiltered) {
      return (
        <EmptyTaskList
          icon={<IconFilterOff aria-hidden />}
          title={m.task_list_no_match_title()}
          description={m.task_list_no_match_description()}
        />
      );
    }
    return (
      <EmptyTaskList
        icon={TASKS_PAGE.icon}
        title={m.task_list_empty_title()}
        description={m.archive_empty_description()}
      />
    );
  }

  return (
    <PageColumn>
      <div className="mb-6 flex flex-col gap-3">
        {/* One field that moves under the title in a narrow column: two fields, one of them hidden, would lose the focus when the width changes. */}
        <PageHeader className="flex-wrap gap-y-3">
          {title}
          <TaskSearchField
            query={query}
            onQueryChange={onQueryChange}
            className="order-1 @2xl/page-column:order-none @2xl/page-column:ml-auto @2xl/page-column:w-60"
          />
          <PageActions className="@2xl/page-column:ml-0">
            {filterControls !== undefined && <TaskFilterMenu controls={filterControls} />}
          </PageActions>
        </PageHeader>
        {filterControls !== undefined && <TaskFilterChips controls={filterControls} />}
      </div>
      <ViewTasks
        view="archive"
        taskListQuery={
          filterControls === undefined
            ? undefined
            : {
                archived: true,
                ...toTaskListQuery(filterControls.viewFilters),
                query: isSearching ? trimmedQuery : undefined,
                sorting: "archivingDate",
              }
        }
        emptyView={renderEmptyView()}
      />
    </PageColumn>
  );
}
