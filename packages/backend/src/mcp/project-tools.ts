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
import {
  defineTool,
  DESTRUCTIVE_AND_IDEMPOTENT,
  READ_ONLY,
  type ToolRegistration,
} from "./define-tool.ts";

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
    description: "List the projects, with their id, name, description and color.",
    inputSchema: z.strictObject({}),
    annotations: READ_ONLY,
    run: listProjects,
  }),
  defineTool({
    name: "assignProject",
    description:
      "Put a task in an existing project. A task belongs to a single project: the project it had is replaced.",
    inputSchema: assignProjectInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: assignProject,
  }),
  defineTool({
    name: "unassignProject",
    description: "Take a task out of its project.",
    inputSchema: unassignProjectInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: unassignProject,
  }),
];
