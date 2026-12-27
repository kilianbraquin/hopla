import type { TaskSummary } from "@/lib/api";

// The subtasks have a single level, which the backend enforces: a subtask has no subtasks, and a parent task no parent
// task.
export function canHaveSubtasks(task: Pick<TaskSummary, "parentTask">): boolean {
  return task.parentTask === null;
}

export function canHaveParentTask(task: Pick<TaskSummary, "subtaskProgress">): boolean {
  return task.subtaskProgress === null;
}
