import { TASKS_PAGE } from "@/lib/tasks-page";

const SELECTED_TASK_SEARCH_PARAM = "task";

export function findSelectedTaskId(searchParams: URLSearchParams): string | null {
  return searchParams.get(SELECTED_TASK_SEARCH_PARAM);
}

// The address of a task leads to the page of its project, or to the Tasks page without one.
export function selectedTaskPath(taskId: number, projectId: number | null): string {
  const viewPath = projectId === null ? `/${TASKS_PAGE.section}` : `/projects/${projectId}`;
  return selectedTaskPathOnPage({ pathname: viewPath, search: "" }, taskId);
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

export function selectedTaskPathOnPage(
  { pathname, search }: { pathname: string; search: string },
  taskId: number,
): string {
  return `${pathname}?${withSelectedTask(new URLSearchParams(search), taskId)}`;
}
