const SELECTED_TASK_SEARCH_PARAM = "task";
// In the address, so that a reload and the Back button of the browser keep it.
const NAVIGATION_SEARCH_PARAM = "navigation";
const NAVIGATION_THROUGH_SIBLINGS = "siblings";

export function findSelectedTaskId(searchParams: URLSearchParams): string | null {
  return searchParams.get(SELECTED_TASK_SEARCH_PARAM);
}

export function isSelectedAmongSiblings(searchParams: URLSearchParams): boolean {
  return searchParams.get(NAVIGATION_SEARCH_PARAM) === NAVIGATION_THROUGH_SIBLINGS;
}

export function withSelectedTask(searchParams: URLSearchParams, taskId: number): URLSearchParams {
  const selectedTaskSearchParams = withoutSelectedTask(searchParams);
  selectedTaskSearchParams.set(SELECTED_TASK_SEARCH_PARAM, String(taskId));
  return selectedTaskSearchParams;
}

export function withTaskSelectedAmongSiblings(
  searchParams: URLSearchParams,
  taskId: number,
): URLSearchParams {
  const selectedTaskSearchParams = withSelectedTask(searchParams, taskId);
  selectedTaskSearchParams.set(NAVIGATION_SEARCH_PARAM, NAVIGATION_THROUGH_SIBLINGS);
  return selectedTaskSearchParams;
}

export function withoutSelectedTask(searchParams: URLSearchParams): URLSearchParams {
  const otherSearchParams = new URLSearchParams(searchParams);
  otherSearchParams.delete(SELECTED_TASK_SEARCH_PARAM);
  otherSearchParams.delete(NAVIGATION_SEARCH_PARAM);
  return otherSearchParams;
}
