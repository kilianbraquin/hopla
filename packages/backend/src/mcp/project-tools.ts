import { z } from "zod";
import {
  assignProject,
  assignProjectInput,
  createProject,
  createProjectInput,
  listProjects,
  unassignProject,
  unassignProjectInput,
  updateProject,
  updateProjectInput,
} from "../actions/projects.ts";
import { getSettings } from "../actions/settings.ts";
import { listTasks } from "../actions/task-queries.ts";
import type { Database } from "../database/client.ts";
import {
  defineTool,
  DESTRUCTIVE_AND_IDEMPOTENT,
  READ_ONLY,
  type ToolRegistration,
} from "./define-tool.ts";

function listProjectsWithParentTasksAndWorkingDirectories(database: Database) {
  const activeParentTasks = listTasks(database, {
    archived: false,
    hasSubtasks: true,
    sorting: "status",
  });
  const parentTasksByProjectId = Map.groupBy(activeParentTasks, (task) => task.project?.id);

  const { workingDirectoriesByProjectId } = getSettings(database);

  return listProjects(database).map((project) => {
    const parentTasks = parentTasksByProjectId.get(project.id) ?? [];
    const workingDirectories = workingDirectoriesByProjectId[project.id] ?? [];
    return {
      ...project,
      ...(workingDirectories.length > 0 && { workingDirectories }),
      ...(parentTasks.length > 0 && {
        parentTasks: parentTasks.map(({ id, title, status }) => ({ id, title, status })),
      }),
    };
  });
}

export const projectTools: ToolRegistration[] = [
  defineTool({
    name: "createProject",
    description:
      "Create a project, optionally with its description and its color. Without a color, the project takes the one the fewest projects have. A project must exist before a task is assigned to it. Two projects can have the same name: listProjects lists the existing ones. Returns the id of the new project.",
    inputSchema: createProjectInput,
    run: (database, input) => ({ projectId: createProject(database, input) }),
  }),
  defineTool({
    name: "updateProject",
    description:
      "Change the name, the description or the color of a project. Omitted fields are left as they are, and null clears the description.",
    inputSchema: updateProjectInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: updateProject,
  }),
  defineTool({
    name: "listProjects",
    description:
      "List the projects, with their id, name, description and color, their working directories (workingDirectories: their paths, the first one being the one a new session opens in by default) and the active parent tasks they hold (parentTasks: their id, title and status). Each of these two fields is left out of a project that has none.",
    inputSchema: z.strictObject({}),
    annotations: READ_ONLY,
    run: listProjectsWithParentTasksAndWorkingDirectories,
  }),
  defineTool({
    name: "assignProject",
    description:
      "Put a task in an existing project. A task belongs to a single project: the project it had is replaced. The subtasks of a parent task move with it, and a subtask is refused until it is taken out of its parent task.",
    inputSchema: assignProjectInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: assignProject,
  }),
  defineTool({
    name: "unassignProject",
    description:
      "Take a task out of its project. The subtasks of a parent task leave it too, and a subtask is refused until it is taken out of its parent task.",
    inputSchema: unassignProjectInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: unassignProject,
  }),
];
