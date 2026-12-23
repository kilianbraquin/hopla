import { matchPath, useLocation, useParams, useSearchParams } from "react-router";
import { ARCHIVE_PAGE } from "@/lib/archive-page";
import { useIsInboxAvailable } from "@/lib/inbox";
import { INBOX_PAGE } from "@/lib/inbox-page";
import { useProjects } from "@/lib/projects";
import { useTags } from "@/lib/tags";
import { taskPath } from "@/lib/task-reference";
import { TASKS_PAGE } from "@/lib/tasks-page";

const SELECTED_TASK_SEARCH_PARAM = "task";

export function findSelectedTaskId(searchParams: URLSearchParams): string | null {
  return searchParams.get(SELECTED_TASK_SEARCH_PARAM);
}

// The address of a task leads to the page of its project, or to the Tasks page without one.
export function selectedTaskPath(taskId: number, projectId: number | null): string {
  const viewPath = projectId === null ? `/${TASKS_PAGE.section}` : `/projects/${projectId}`;
  return `${viewPath}?${withSelectedTask(new URLSearchParams(), taskId)}`;
}

export function withSelectedTask(searchParams: URLSearchParams, taskId: number): URLSearchParams {
  const selectedTaskSearchParams = new URLSearchParams(searchParams);
  selectedTaskSearchParams.set(SELECTED_TASK_SEARCH_PARAM, String(taskId));
  return selectedTaskSearchParams;
}

export function withoutSelectedTask(searchParams: URLSearchParams): URLSearchParams {
  const otherSearchParams = new URLSearchParams(searchParams);
  otherSearchParams.delete(SELECTED_TASK_SEARCH_PARAM);
  return otherSearchParams;
}

// A page that only shows a message, as the one of a deleted project does, has no dialog.
function useHasTaskDialogOnCurrentPage(): boolean {
  const { pathname } = useLocation();
  const { projectId, tagId } = useParams();
  const projects = useProjects();
  const tags = useTags();
  const isInboxAvailable = useIsInboxAvailable();

  if (projectId !== undefined) {
    return projects.some((project) => String(project.id) === projectId);
  }
  if (tagId !== undefined) {
    return tags.some((tag) => String(tag.id) === tagId);
  }
  if (matchPath(`/${INBOX_PAGE.section}`, pathname) !== null) {
    return isInboxAvailable;
  }
  return [TASKS_PAGE, ARCHIVE_PAGE].some(
    (page) => matchPath(`/${page.section}`, pathname) !== null,
  );
}

// A task is selected over the current page, whether its rows list the task or not. A page without
// the dialog of a task gives way to the one its address leads to.
export function useSelectedTaskPathOnCurrentPage(): (taskId: number) => string {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const hasTaskDialogOnCurrentPage = useHasTaskDialogOnCurrentPage();

  return (taskId) =>
    hasTaskDialogOnCurrentPage
      ? `${pathname}?${withSelectedTask(searchParams, taskId)}`
      : taskPath(taskId);
}
