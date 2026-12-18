import { queryOptions, skipToken } from "@tanstack/react-query";
import { fetchTask } from "@/lib/api";

export function taskQueryOptions(taskId: string | undefined) {
  return queryOptions({
    queryKey: ["task", taskId],
    queryFn: taskId === undefined ? skipToken : () => fetchTask(taskId),
  });
}
