const SELECTED_TASK_SEARCH_PARAM = "task";

export function findSelectedTaskId(searchParams: URLSearchParams): string | null {
  return searchParams.get(SELECTED_TASK_SEARCH_PARAM);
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
