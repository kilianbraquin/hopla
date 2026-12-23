import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import {
  ActorNotFoundError,
  ProjectNotFoundError,
  ProjectPositionOutOfRangeError,
  TaskNotFoundError,
} from "../../src/actions/errors.ts";
import {
  assignProject,
  createProject,
  deleteProject,
  listProjects,
  moveProject,
  unassignProject,
  updateProject,
} from "../../src/actions/projects.ts";
import { getSettings, updateSettings } from "../../src/actions/settings.ts";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { PROJECT_COLORS, taskActors } from "../../src/database/schema.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;
let taskId: number;

beforeEach(() => {
  database = openTestDatabase();
  taskId = createTask(database, { actorId: "agent-00000001", title: "Ship the feature" });
});

function listProjectIds(): number[] {
  return listProjects(database).map((project) => project.id);
}

test("projects are listed in the order they were created and two projects can have the same name", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const otherWebsiteId = createProject(database, { actorId: "agent-00000002", name: "website" });

  expect(listProjectIds()).toEqual([websiteId, billingId, otherWebsiteId]);
});

test("a project is moved up and down the list of projects without a change to its tasks", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const mobileId = createProject(database, { actorId: "agent-00000001", name: "mobile" });
  const exportTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Fix the export",
    projectId: mobileId,
  });

  moveProject(database, { actorId: "agent-00000002", projectId: mobileId, position: 0 });
  expect(listProjectIds()).toEqual([mobileId, websiteId, billingId]);

  moveProject(database, { actorId: "agent-00000002", projectId: mobileId, position: 1 });
  expect(listProjectIds()).toEqual([websiteId, mobileId, billingId]);

  moveProject(database, { actorId: "agent-00000002", projectId: websiteId, position: 2 });
  expect(listProjectIds()).toEqual([mobileId, billingId, websiteId]);
  expect(actorIdsThatChangedTask(database, exportTaskId)).toEqual(["agent-00000001"]);
});

test("moving a project to the position it has leaves the list as it is", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  moveProject(database, { actorId: "agent-00000001", projectId: billingId, position: 1 });

  expect(listProjectIds()).toEqual([websiteId, billingId]);
});

test("a project cannot be moved past the last position or to a negative one", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    moveProject(database, { actorId: "agent-00000001", projectId: websiteId, position: 2 }),
  ).toThrow(ProjectPositionOutOfRangeError);
  expect(() =>
    moveProject(database, { actorId: "agent-00000001", projectId: websiteId, position: -1 }),
  ).toThrow(ZodError);
  expect(listProjectIds()).toEqual([websiteId, billingId]);
});

test("a project that does not exist and an unknown actor cannot move a project", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    moveProject(database, { actorId: "agent-00000001", projectId: 42, position: 0 }),
  ).toThrow(ProjectNotFoundError);
  expect(() =>
    moveProject(database, { actorId: "agent-99999999", projectId: billingId, position: 0 }),
  ).toThrow(ActorNotFoundError);
  expect(listProjectIds()).toEqual([websiteId, billingId]);
});

test("a project created after a deletion goes last and the projects left are still moved", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const mobileId = createProject(database, { actorId: "agent-00000001", name: "mobile" });

  deleteProject(database, { actorId: "agent-00000001", projectId: websiteId });
  const backendId = createProject(database, { actorId: "agent-00000001", name: "backend" });
  expect(listProjectIds()).toEqual([billingId, mobileId, backendId]);

  moveProject(database, { actorId: "agent-00000001", projectId: backendId, position: 1 });
  expect(listProjectIds()).toEqual([billingId, backendId, mobileId]);
});

test("deleting a project closes the gap it leaves, so that the last one left is still moved", () => {
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const mobileId = createProject(database, { actorId: "agent-00000001", name: "mobile" });

  deleteProject(database, { actorId: "agent-00000001", projectId: websiteId });
  moveProject(database, { actorId: "agent-00000001", projectId: mobileId, position: 0 });

  expect(listProjectIds()).toEqual([mobileId, billingId]);
});

test("a project is renamed and keeps its tasks", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  assignProject(database, { actorId: "agent-00000001", taskId, projectId });

  updateProject(database, { actorId: "agent-00000002", projectId, name: "invoicing" });

  expect(listProjects(database)).toEqual([
    { id: projectId, name: "invoicing", description: null, color: "teal" },
  ]);
  expect(getTask(database, { taskId }).project).toEqual({
    id: projectId,
    name: "invoicing",
    color: "teal",
  });
  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

function listProjectColors(): string[] {
  return listProjects(database)
    .toSorted((firstProject, secondProject) => firstProject.id - secondProject.id)
    .map((project) => project.color);
}

test("projects created without a color take the colors of the palette in order, then the first one again", () => {
  for (const _color of PROJECT_COLORS) {
    createProject(database, { actorId: "agent-00000001", name: "billing" });
  }
  expect(listProjectColors()).toEqual([...PROJECT_COLORS]);

  createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(listProjectColors().at(-1)).toBe("teal");
});

test("a project created without a color takes the one the fewest projects have", () => {
  createProject(database, { actorId: "agent-00000001", name: "billing", color: "sky" });
  createProject(database, { actorId: "agent-00000001", name: "website", color: "teal" });
  createProject(database, { actorId: "agent-00000001", name: "support", color: "teal" });

  createProject(database, { actorId: "agent-00000001", name: "search" });

  expect(listProjectColors()).toEqual(["sky", "teal", "teal", "amber"]);
});

test("a project changes color and keeps its name and its tasks", () => {
  const projectId = createProject(database, {
    actorId: "agent-00000001",
    name: "billing",
    color: "rose",
  });
  assignProject(database, { actorId: "agent-00000001", taskId, projectId });

  updateProject(database, { actorId: "agent-00000002", projectId, color: "indigo" });

  expect(listProjects(database)).toEqual([
    { id: projectId, name: "billing", description: null, color: "indigo" },
  ]);
  expect(getTask(database, { taskId }).project).toMatchObject({ id: projectId, color: "indigo" });
  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a project is created with a description, which is changed and cleared without touching its name", () => {
  const projectId = createProject(database, {
    actorId: "agent-00000001",
    name: "billing",
    description: "  Invoices and payments of the customers  ",
  });
  expect(listProjects(database)).toMatchObject([
    { name: "billing", description: "Invoices and payments of the customers" },
  ]);

  updateProject(database, {
    actorId: "agent-00000002",
    projectId,
    description: "Invoices, payments and refunds",
  });
  expect(listProjects(database)).toMatchObject([
    { name: "billing", description: "Invoices, payments and refunds" },
  ]);

  updateProject(database, { actorId: "agent-00000002", projectId, description: null });
  expect(listProjects(database)).toMatchObject([{ name: "billing", description: null }]);
});

test("a project keeps its description when its other fields change", () => {
  const projectId = createProject(database, {
    actorId: "agent-00000001",
    name: "billing",
    description: "Invoices and payments of the customers",
  });

  updateProject(database, { actorId: "agent-00000001", projectId, name: "invoicing" });

  expect(listProjects(database)).toMatchObject([
    { name: "invoicing", description: "Invoices and payments of the customers" },
  ]);
});

test("a project cannot have an empty description or one of more than 500 characters", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    createProject(database, { actorId: "agent-00000001", name: "website", description: " " }),
  ).toThrow(ZodError);
  expect(() =>
    updateProject(database, { actorId: "agent-00000001", projectId, description: "a".repeat(501) }),
  ).toThrow(ZodError);
  updateProject(database, { actorId: "agent-00000001", projectId, description: "a".repeat(500) });
  expect(listProjects(database)).toMatchObject([{ description: "a".repeat(500) }]);
});

test("the project of a task does not carry its description", () => {
  const projectId = createProject(database, {
    actorId: "agent-00000001",
    name: "billing",
    description: "Invoices and payments of the customers",
  });
  assignProject(database, { actorId: "agent-00000001", taskId, projectId });

  expect(getTask(database, { taskId }).project).toEqual({
    id: projectId,
    name: "billing",
    color: "teal",
  });
});

test("a project cannot take a color that is not in the palette", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    createProject(database, {
      actorId: "agent-00000001",
      name: "website",
      // @ts-expect-error The palette has no such color.
      color: "red",
    }),
  ).toThrow(ZodError);
  expect(() =>
    updateProject(database, {
      actorId: "agent-00000001",
      projectId,
      // @ts-expect-error The palette has no such color.
      color: "red",
    }),
  ).toThrow(ZodError);
  expect(listProjectColors()).toEqual(["teal"]);
});

test("updating a project without any field leaves it as it is", () => {
  const projectId = createProject(database, {
    actorId: "agent-00000001",
    name: "billing",
    description: "Invoices and payments",
  });

  updateProject(database, { actorId: "agent-00000001", projectId });

  expect(listProjects(database)).toMatchObject([
    { name: "billing", description: "Invoices and payments" },
  ]);
});

test("a project cannot be renamed to an empty name", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    updateProject(database, { actorId: "agent-00000001", projectId, name: " " }),
  ).toThrow(ZodError);
});

test("a project that does not exist cannot be updated", () => {
  expect(() =>
    updateProject(database, { actorId: "agent-00000001", projectId: 42, name: "billing" }),
  ).toThrow(ProjectNotFoundError);
});

test("a deleted project is gone with its tasks, archived ones included", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const invoiceTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Fix the invoice export",
    links: ["https://github.com/acme/app/pull/12"],
    projectId,
  });
  const cleanupTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Clean up old invoices",
    status: "DONE",
    projectId,
  });

  deleteProject(database, { actorId: "agent-00000002", projectId });

  expect(listProjects(database)).toEqual([]);
  expect(() => getTask(database, { taskId: invoiceTaskId })).toThrow(TaskNotFoundError);
  expect(() => getTask(database, { taskId: cleanupTaskId })).toThrow(TaskNotFoundError);
  const taskIdsWithActors = database
    .select({ taskId: taskActors.taskId })
    .from(taskActors)
    .all()
    .map((taskActor) => taskActor.taskId);
  expect(new Set(taskIdsWithActors)).toEqual(new Set([taskId]));
});

test("deleting a project leaves the other projects, their tasks and the tasks without a project", () => {
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  createTask(database, {
    actorId: "agent-00000001",
    title: "Fix the invoice export",
    projectId: billingId,
  });
  const homepageTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Redesign the homepage",
    projectId: websiteId,
  });
  const taskWithoutProject = getTask(database, { taskId });
  const homepageTask = getTask(database, { taskId: homepageTaskId });

  deleteProject(database, { actorId: "agent-00000001", projectId: billingId });

  expect(listProjects(database)).toMatchObject([{ id: websiteId }]);
  expect(getTask(database, { taskId })).toEqual(taskWithoutProject);
  expect(getTask(database, { taskId: homepageTaskId })).toEqual(homepageTask);
  expect(listTasks(database, {})).toHaveLength(2);
});

test("a deleted project is gone with its working directories, and the other projects keep theirs", () => {
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });
  updateSettings(database, {
    workingDirectoriesByProjectId: {
      [billingId]: ["/repositories/billing", "/repositories/packages"],
      [websiteId]: ["/repositories/packages", "/repositories/website"],
    },
  });

  deleteProject(database, { actorId: "agent-00000001", projectId: billingId });

  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [websiteId]: ["/repositories/packages", "/repositories/website"],
  });
});

test("a project that does not exist cannot be deleted", () => {
  expect(() => deleteProject(database, { actorId: "agent-00000001", projectId: 42 })).toThrow(
    ProjectNotFoundError,
  );
});

test("an unknown actor cannot delete a project", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() => deleteProject(database, { actorId: "agent-99999999", projectId })).toThrow(
    ActorNotFoundError,
  );
  expect(listProjects(database)).toMatchObject([{ id: projectId }]);
});

test("a task cannot be assigned a project that does not exist", () => {
  expect(() =>
    assignProject(database, { actorId: "agent-00000001", taskId, projectId: 42 }),
  ).toThrow(ProjectNotFoundError);
  expect(getTask(database, { taskId }).project).toBeNull();
});

test("a task belongs to a single project and assigning another one replaces it", () => {
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });

  assignProject(database, { actorId: "agent-00000002", taskId, projectId: websiteId });
  assignProject(database, { actorId: "agent-00000002", taskId, projectId: billingId });

  expect(getTask(database, { taskId }).project).toEqual({
    id: billingId,
    name: "billing",
    color: "teal",
  });
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("assigning the project the task already has records no change", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  assignProject(database, { actorId: "agent-00000001", taskId, projectId });

  assignProject(database, { actorId: "agent-00000002", taskId, projectId });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a task is taken out of its project and recorded with the actor id", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  assignProject(database, { actorId: "agent-00000001", taskId, projectId });

  unassignProject(database, { actorId: "agent-00000002", taskId });

  expect(getTask(database, { taskId }).project).toBeNull();
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("unassigning the project of a task that has none records no change", () => {
  unassignProject(database, { actorId: "agent-00000002", taskId });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});
