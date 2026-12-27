import {
  addWorkingDirectories,
  addWorkingDirectoriesInput,
  removeWorkingDirectory,
  removeWorkingDirectoryInput,
} from "../actions/settings.ts";
import { defineTool, DESTRUCTIVE, IDEMPOTENT, type ToolRegistration } from "./define-tool.ts";

export const workingDirectoryTools: ToolRegistration[] = [
  defineTool({
    name: "addWorkingDirectories",
    description:
      "Add working directories to a project, after the ones it has, so that the user opens a new Claude Code session in them from a task of the project. The ones it already has are left as they are. For a repository, give the root of its main checkout rather than a worktree, which does not last. The application shows them only while its Claude Code integration is enabled, which the user does in its settings.",
    inputSchema: addWorkingDirectoriesInput,
    annotations: IDEMPOTENT,
    run: addWorkingDirectories,
  }),
  defineTool({
    name: "removeWorkingDirectory",
    description:
      "Remove a working directory from a project, designated by its path. The folder itself is left untouched on the machine.",
    inputSchema: removeWorkingDirectoryInput,
    annotations: DESTRUCTIVE,
    run: removeWorkingDirectory,
  }),
];
