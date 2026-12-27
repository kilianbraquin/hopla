import {
  assignParentTask,
  assignParentTaskInput,
  unassignParentTask,
  unassignParentTaskInput,
} from "../actions/parent-tasks.ts";
import { defineTool, DESTRUCTIVE_AND_IDEMPOTENT, type ToolRegistration } from "./define-tool.ts";

export const parentTaskTools: ToolRegistration[] = [
  defineTool({
    name: "assignParentTask",
    description:
      "Make a task a subtask of another one, its parent task (parentTaskId). A task has a single parent task: the one it had is replaced. The task moves to the project of its parent task, or out of its project when the parent task has none. There is a single level: a subtask cannot be a parent task, and a task that has subtasks cannot have a parent task.",
    inputSchema: assignParentTaskInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: assignParentTask,
  }),
  defineTool({
    name: "unassignParentTask",
    description: "Take a subtask out of its parent task. It stays in its project.",
    inputSchema: unassignParentTaskInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: unassignParentTask,
  }),
];
