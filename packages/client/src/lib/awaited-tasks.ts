import type { AwaitedTask, TaskSummary, WaitingFor } from "@/lib/api";
import { isArchivedStatus } from "@/lib/task-statuses";

export function countActiveTasks(awaitedTasks: AwaitedTask[]): number {
  return awaitedTasks.filter(({ status }) => !isArchivedStatus(status)).length;
}

export function getAwaitedTasks(waitingFor: WaitingFor | null): AwaitedTask[] {
  return waitingFor?.kind === "tasks" ? waitingFor.tasks : [];
}

export function toWaitingFor(awaitedTasks: AwaitedTask[]): WaitingFor | null {
  if (awaitedTasks.length === 0) {
    return null;
  }
  return {
    kind: "tasks",
    tasks: awaitedTasks,
    isFulfilled: countActiveTasks(awaitedTasks) === 0,
  };
}

// Waiting for one of these tasks would close a cycle. Each has its next task on the way to this one,
// which is this one when it waits for it directly.
export function findWaitingChainsTo(
  taskId: number,
  activeTasks: TaskSummary[],
): Map<number, number> {
  const nextTaskIdInChainByWaitingTaskId = new Map<number, number>();
  const reachedTaskIds = new Set([taskId]);
  // The iteration of a set goes through the values added to it on the way.
  for (const reachedTaskId of reachedTaskIds) {
    for (const { id, waitingFor } of activeTasks) {
      const isWaitingForReachedTask =
        waitingFor?.kind === "tasks" && waitingFor.tasks.some((task) => task.id === reachedTaskId);
      if (isWaitingForReachedTask && !reachedTaskIds.has(id)) {
        reachedTaskIds.add(id);
        nextTaskIdInChainByWaitingTaskId.set(id, reachedTaskId);
      }
    }
  }
  return nextTaskIdInChainByWaitingTaskId;
}
