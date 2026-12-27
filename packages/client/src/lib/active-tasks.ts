import { useQuery } from "@tanstack/react-query";
import Fuse, { type IFuseOptions } from "fuse.js";
import { useMemo } from "react";
import { fetchTasks, type TaskFilters, type TaskSummary } from "@/lib/api";

const ACTIVE_TASK_FILTERS: TaskFilters = { archived: false };

export const MATCHING_OPTIONS = {
  threshold: 0.3,
  ignoreLocation: true,
  ignoreDiacritics: true,
} satisfies IFuseOptions<unknown>;

const TASK_FUSE_OPTIONS: IFuseOptions<TaskSummary> = {
  ...MATCHING_OPTIONS,
  keys: [
    { name: "title", weight: 3 },
    { name: "links", weight: 2 },
    { name: "tags.name", weight: 2 },
    { name: "project.name", weight: 1 },
  ],
  useTokenSearch: true,
  tokenMatch: "all",
};

export function useActiveTasks() {
  const { data: activeTasks, isLoadingError: haveActiveTasksLoadFailed } = useQuery({
    queryKey: ["tasks", ACTIVE_TASK_FILTERS],
    queryFn: () => fetchTasks(ACTIVE_TASK_FILTERS),
  });
  const fuse = useMemo(() => new Fuse(activeTasks ?? [], TASK_FUSE_OPTIONS), [activeTasks]);

  function searchActiveTasks(query: string): TaskSummary[] {
    return fuse.search(query).map((result) => result.item);
  }

  return { activeTasks, haveActiveTasksLoadFailed, searchActiveTasks };
}
