import { useState } from "react";
import { TaskPicker } from "@/components/task/task-picker";
import { useActiveTasks } from "@/lib/active-tasks";
import type { AwaitedTask, TaskSummary } from "@/lib/api";
import { findWaitingChainsTo } from "@/lib/awaited-tasks";
import { m } from "@/paraglide/messages.js";

export function TaskAwaitedTaskPicker({
  task,
  awaitedTasks,
  onAwaitedTasksChange,
}: {
  task: Pick<TaskSummary, "id" | "project">;
  awaitedTasks: AwaitedTask[];
  onAwaitedTasksChange: (awaitedTasks: AwaitedTask[]) => void;
}) {
  const { activeTasks = [] } = useActiveTasks();
  // A task checked or unchecked keeps its place until the next opening.
  const [awaitedTasksAtOpening] = useState(awaitedTasks);
  const nextTaskIdInChainByWaitingTaskId = findWaitingChainsTo(task.id, activeTasks);

  function isAwaited(taskId: number): boolean {
    return awaitedTasks.some(({ id }) => id === taskId);
  }

  function getDisabledReason(taskId: number): string | undefined {
    const nextTaskIdInChain = nextTaskIdInChainByWaitingTaskId.get(taskId);
    if (nextTaskIdInChain === undefined) {
      return undefined;
    }
    return nextTaskIdInChain === task.id
      ? m.waiting_cycle_direct()
      : m.waiting_cycle_through_task({ taskId: nextTaskIdInChain });
  }

  function toggleAwaitedTask(pickedTask: AwaitedTask) {
    onAwaitedTasksChange(
      isAwaited(pickedTask.id)
        ? awaitedTasks.filter(({ id }) => id !== pickedTask.id)
        : [...awaitedTasks, pickedTask],
    );
  }

  return (
    <TaskPicker
      task={task}
      placeholder={m.task_search_placeholder()}
      canPick={() => true}
      tasksToPutFirst={awaitedTasksAtOpening}
      isChecked={isAwaited}
      getDisabledReason={getDisabledReason}
      autoFocus
      onPick={toggleAwaitedTask}
    />
  );
}
