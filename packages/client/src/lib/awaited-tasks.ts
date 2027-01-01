import type { AwaitedTask } from "@/lib/api";
import { isArchivedStatus } from "@/lib/task-statuses";

export function keepActiveTasks(awaitedTasks: AwaitedTask[]): AwaitedTask[] {
  return awaitedTasks.filter(({ status }) => !isArchivedStatus(status));
}
