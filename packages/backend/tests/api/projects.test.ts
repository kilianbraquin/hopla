import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createProject } from "../../src/actions/projects.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "../actions/actors-that-changed-task.ts";
import { TEST_HOST } from "../test-app.ts";
import { ACTOR_ID, openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let app: SampleApi["app"];
let get: SampleApi["get"];
let database: Database;
let invoiceTaskId: number;
let billingProjectId: number;

async function putTaskProject(taskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/project`, {
    method: "PUT",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function postProject(body: unknown): Promise<Response> {
  return app.request("/api/projects", {
    method: "POST",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function patchProject(projectId: number, body: unknown): Promise<Response> {
  return app.request(`/api/projects/${projectId}`, {
    method: "PATCH",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function putProjectPosition(projectId: number, body: unknown): Promise<Response> {
  return app.request(`/api/projects/${projectId}/position`, {
    method: "PUT",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function deleteProject(projectId: number): Promise<Response> {
  return app.request(`/api/projects/${projectId}`, {
    method: "DELETE",
    headers: { host: TEST_HOST },
  });
}

async function deleteTaskProject(taskId: number): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/project`, {
    method: "DELETE",
    headers: { host: TEST_HOST },
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ app, get, database, invoiceTaskId, billingProjectId } = openApiWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("PUT /api/tasks/:id/project moves the task to a project in the name of the client actor", async () => {
  const supportProjectId = createProject(database, { actorId: ACTOR_ID, name: "support" });

  const response = await putTaskProject(invoiceTaskId, { projectId: supportProjectId });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.project).toMatchObject({ id: supportProjectId, name: "support" });
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PUT /api/tasks/:id/project records nothing when the task is already in the project", async () => {
  const response = await putTaskProject(invoiceTaskId, { projectId: billingProjectId });

  expect(response.status).toBe(204);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).not.toContain("client");
});

test("PUT /api/tasks/:id/project answers 404 for a task or a project that does not exist and 400 without a project", async () => {
  const unknownTask = await putTaskProject(9999, { projectId: billingProjectId });
  const unknownProject = await putTaskProject(invoiceTaskId, { projectId: 9999 });
  const missingProject = await putTaskProject(invoiceTaskId, {});

  expect(unknownTask.status).toBe(404);
  expect(unknownProject.status).toBe(404);
  expect(missingProject.status).toBe(400);
});

test("DELETE /api/tasks/:id/project takes the task out of its project in the name of the client actor", async () => {
  const response = await deleteTaskProject(invoiceTaskId);

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.project).toBeNull();
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("DELETE /api/tasks/:id/project answers 404 for a task that does not exist", async () => {
  const response = await deleteTaskProject(9999);

  expect(response.status).toBe(404);
});

test("PUT and DELETE /api/tasks/:id/project answer 409 for a subtask", async () => {
  const supportProjectId = createProject(database, { actorId: ACTOR_ID, name: "support" });
  const subtaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Test the export",
    parentTaskId: invoiceTaskId,
  });

  const moved = await putTaskProject(subtaskId, { projectId: supportProjectId });
  const takenOut = await deleteTaskProject(subtaskId);

  expect(moved.status).toBe(409);
  expect(takenOut.status).toBe(409);
  const task = await (await get(`/api/tasks/${subtaskId}`)).json();
  expect(task.project).toMatchObject({ id: billingProjectId });
});

test("GET /api/projects lists the projects with the number of their active tasks", async () => {
  const emptyProjectId = createProject(database, {
    actorId: ACTOR_ID,
    name: "empty",
    color: "sky",
  });

  const response = await get("/api/projects");

  expect(await response.json()).toEqual([
    {
      id: billingProjectId,
      name: "billing",
      description: null,
      color: "teal",
      activeTaskCount: 1,
    },
    { id: emptyProjectId, name: "empty", description: null, color: "sky", activeTaskCount: 0 },
  ]);
});

test("PATCH /api/projects/:id changes the color of the project, which its tasks show", async () => {
  const response = await patchProject(billingProjectId, { color: "violet" });

  expect(response.status).toBe(204);
  const projects = await (await get("/api/projects")).json();
  expect(projects).toMatchObject([{ id: billingProjectId, name: "billing", color: "violet" }]);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.project).toMatchObject({ id: billingProjectId, color: "violet" });
});

test("PATCH /api/projects/:id renames the project", async () => {
  const response = await patchProject(billingProjectId, { name: "invoicing" });

  expect(response.status).toBe(204);
  const projects = await (await get("/api/projects")).json();
  expect(projects).toEqual([
    {
      id: billingProjectId,
      name: "invoicing",
      description: null,
      color: "teal",
      activeTaskCount: 1,
    },
  ]);
});

test("PATCH /api/projects/:id changes the description of the project, then clears it", async () => {
  const changed = await patchProject(billingProjectId, { description: "Invoices and payments" });

  expect(changed.status).toBe(204);
  expect(await (await get("/api/projects")).json()).toMatchObject([
    { id: billingProjectId, description: "Invoices and payments" },
  ]);

  const cleared = await patchProject(billingProjectId, { description: null });

  expect(cleared.status).toBe(204);
  expect(await (await get("/api/projects")).json()).toMatchObject([
    { id: billingProjectId, description: null },
  ]);
});

test("PATCH /api/projects/:id leaves the fields it is not given as they are", async () => {
  await patchProject(billingProjectId, { description: "Invoices and payments" });

  const response = await patchProject(billingProjectId, {});

  expect(response.status).toBe(204);
  const projects = await (await get("/api/projects")).json();
  expect(projects).toEqual([
    {
      id: billingProjectId,
      name: "billing",
      description: "Invoices and payments",
      color: "teal",
      activeTaskCount: 1,
    },
  ]);
});

test("PATCH /api/projects/:id answers 404 for a project that does not exist and 400 for an invalid change", async () => {
  const unknownProject = await patchProject(9999, { color: "violet" });
  const unknownColor = await patchProject(billingProjectId, { color: "red" });
  const emptyName = await patchProject(billingProjectId, { name: "" });
  const emptyDescription = await patchProject(billingProjectId, { description: "" });
  const workingDirectories = await patchProject(billingProjectId, {
    workingDirectories: ["/repositories/billing"],
  });
  const otherField = await patchProject(billingProjectId, { color: "violet", id: 2 });

  expect(unknownProject.status).toBe(404);
  expect(unknownColor.status).toBe(400);
  expect(emptyName.status).toBe(400);
  expect(emptyDescription.status).toBe(400);
  expect(workingDirectories.status).toBe(400);
  expect(otherField.status).toBe(400);
  const projects = await (await get("/api/projects")).json();
  expect(projects).toEqual([
    { id: billingProjectId, name: "billing", description: null, color: "teal", activeTaskCount: 1 },
  ]);
});

test("PUT /api/projects/:id/position moves the project in the list of projects", async () => {
  const websiteProjectId = createProject(database, { actorId: ACTOR_ID, name: "website" });

  const response = await putProjectPosition(websiteProjectId, { position: 0 });

  expect(response.status).toBe(204);
  const projects: { id: number }[] = await (await get("/api/projects")).json();
  expect(projects.map((project) => project.id)).toEqual([websiteProjectId, billingProjectId]);
});

test("PUT /api/projects/:id/position answers 404 for a project that does not exist and 400 for a position out of range", async () => {
  const websiteProjectId = createProject(database, { actorId: ACTOR_ID, name: "website" });

  const unknownProject = await putProjectPosition(9999, { position: 0 });
  const positionPastTheLast = await putProjectPosition(billingProjectId, { position: 2 });
  const negativePosition = await putProjectPosition(websiteProjectId, { position: -1 });
  const missingPosition = await putProjectPosition(websiteProjectId, {});

  expect(unknownProject.status).toBe(404);
  expect(positionPastTheLast.status).toBe(400);
  expect(negativePosition.status).toBe(400);
  expect(missingPosition.status).toBe(400);
  const projects: { id: number }[] = await (await get("/api/projects")).json();
  expect(projects.map((project) => project.id)).toEqual([billingProjectId, websiteProjectId]);
});

test("DELETE /api/projects/:id deletes the project with its tasks and leaves the other tasks", async () => {
  const response = await deleteProject(billingProjectId);

  expect(response.status).toBe(204);
  expect(await (await get("/api/projects")).json()).toEqual([]);
  expect((await get(`/api/tasks/${invoiceTaskId}`)).status).toBe(404);
  const listedTasks: { title: string }[] = await (await get("/api/tasks")).json();
  expect(listedTasks.map((task) => task.title)).toEqual(["Write the quarterly report"]);
});

test("DELETE /api/projects/:id answers 404 for a project that does not exist", async () => {
  const response = await deleteProject(9999);

  expect(response.status).toBe(404);
});

test("POST /api/projects creates a project with its description and its color", async () => {
  const response = await postProject({
    name: "support",
    description: "Answers to the customers",
    color: "violet",
  });

  expect(response.status).toBe(201);
  const { id: supportProjectId } = await response.json();
  const projects = await (await get("/api/projects")).json();
  expect(projects).toContainEqual({
    id: supportProjectId,
    name: "support",
    description: "Answers to the customers",
    color: "violet",
    activeTaskCount: 0,
  });
});

test("POST /api/projects gives a project created with a name alone the least used color and no description", async () => {
  const response = await postProject({ name: "support" });

  expect(response.status).toBe(201);
  const { id: supportProjectId } = await response.json();
  const projects = await (await get("/api/projects")).json();
  expect(projects).toContainEqual({
    id: supportProjectId,
    name: "support",
    description: null,
    color: "sky",
    activeTaskCount: 0,
  });
});

test("POST /api/projects creates a project with the name of another one", async () => {
  const response = await postProject({ name: "billing" });

  expect(response.status).toBe(201);
  const projects = await (await get("/api/projects")).json();
  expect(projects).toHaveLength(2);
});

test("POST /api/projects answers 400 for an invalid project and creates nothing", async () => {
  const missingName = await postProject({ color: "violet" });
  const emptyName = await postProject({ name: "" });
  const unknownColor = await postProject({ name: "support", color: "red" });
  const workingDirectories = await postProject({
    name: "support",
    workingDirectories: ["/repositories/support"],
  });
  const otherField = await postProject({ name: "support", actorId: "agent-00000001" });

  expect(missingName.status).toBe(400);
  expect(emptyName.status).toBe(400);
  expect(unknownColor.status).toBe(400);
  expect(workingDirectories.status).toBe(400);
  expect(otherField.status).toBe(400);
  const projects = await (await get("/api/projects")).json();
  expect(projects).toHaveLength(1);
});
