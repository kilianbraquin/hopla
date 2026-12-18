import {
  addSubtasks,
  addSubtasksInput,
  checkSubtask,
  checkSubtaskInput,
  moveSubtask,
  moveSubtaskInput,
  removeSubtask,
  removeSubtaskInput,
  renameSubtask,
  renameSubtaskInput,
  uncheckSubtask,
  uncheckSubtaskInput,
} from "../actions/subtasks.ts";
import {
  defineTool,
  DESTRUCTIVE,
  DESTRUCTIVE_AND_IDEMPOTENT,
  IDEMPOTENT,
  type ToolRegistration,
} from "./define-tool.ts";

export const subtaskTools: ToolRegistration[] = [
  defineTool({
    name: "addSubtasks",
    description:
      "Add one or several subtasks to a task in a single call, in the order given, at the end unless a position is given. Returns the new subtasks, each with the id that checkSubtask takes.",
    inputSchema: addSubtasksInput,
    run: (database, input) => ({ subtasks: addSubtasks(database, input) }),
  }),
  defineTool({
    name: "renameSubtask",
    description: "Change the title of a subtask.",
    inputSchema: renameSubtaskInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: renameSubtask,
  }),
  defineTool({
    name: "checkSubtask",
    description: "Mark a subtask as done. Subtasks can be checked in any order.",
    inputSchema: checkSubtaskInput,
    annotations: IDEMPOTENT,
    run: checkSubtask,
  }),
  defineTool({
    name: "uncheckSubtask",
    description: "Mark a subtask as not done.",
    inputSchema: uncheckSubtaskInput,
    annotations: IDEMPOTENT,
    run: uncheckSubtask,
  }),
  defineTool({
    name: "moveSubtask",
    description: "Move a subtask to another position in the list of subtasks of its task.",
    inputSchema: moveSubtaskInput,
    annotations: IDEMPOTENT,
    run: moveSubtask,
  }),
  defineTool({
    name: "removeSubtask",
    description: "Remove a subtask from its task.",
    inputSchema: removeSubtaskInput,
    annotations: DESTRUCTIVE,
    run: removeSubtask,
  }),
];
