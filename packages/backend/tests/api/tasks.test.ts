import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { assignTag, createTag } from "../../src/actions/tags.ts";
import { createTask, updateTask } from "../../src/actions/tasks.ts";
import { createApp } from "../../src/app.ts";
import type { Database } from "../../src/database/client.ts";
import { tasks } from "../../src/database/schema.ts";
import { actorIdsThatChangedTask } from "../actions/actors-that-changed-task.ts";
import { TEST_HOST } from "../test-app.ts";
import { openTestDatabase } from "../test-database.ts";
import { ACTOR_ID, openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let app: SampleApi["app"];
let get: SampleApi["get"];
let database: Database;
let invoiceTaskId: number;
let cleanupTaskId: number;
let billingProjectId: number;

async function postTask(body: unknown): Promise<Response> {
  return app.request("/api/tasks", {
    method: "POST",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function postGettingStartedTasks(databaseWithoutTask: Database, body: unknown) {
  return createApp(databaseWithoutTask).request(`http://${TEST_HOST}/api/getting-started-tasks`, {
    method: "POST",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function patchTask(taskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function putTaskParentTask(taskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/parent-task`, {
    method: "PUT",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function deleteTaskParentTask(taskId: number): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/parent-task`, {
    method: "DELETE",
    headers: { host: TEST_HOST },
  });
}

function parentTaskIdOf(taskId: number) {
  return database
    .select({ parentTaskId: tasks.parentTaskId })
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .get()?.parentTaskId;
}

async function deleteTask(taskId: number): Promise<Response> {
  return app.request(`/api/tasks/${taskId}`, { method: "DELETE", headers: { host: TEST_HOST } });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ app, get, database, invoiceTaskId, cleanupTaskId, billingProjectId } =
    openApiWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("GET /api/tasks lists active or archived tasks, most recently modified first", async () => {
  const active = await get("/api/tasks?archived=false");
  const archived = await get("/api/tasks?archived=true");

  expect(active.status).toBe(200);
  expect(await active.json()).toMatchObject([
    { id: invoiceTaskId, title: "Fix the invoice export", status: "NEXT" },
    { title: "Write the quarterly report" },
  ]);
  expect(await archived.json()).toMatchObject([{ id: cleanupTaskId, status: "DONE" }]);
});

test("GET /api/tasks filters on a project", async () => {
  const response = await get(`/api/tasks?archived=false&projectId=${billingProjectId}`);

  expect(await response.json()).toMatchObject([{ id: invoiceTaskId }]);
});

test("GET /api/tasks answers 404 for a project that does not exist", async () => {
  const response = await get("/api/tasks?projectId=42");

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Project 42 does not exist" });
});

test("GET /api/tasks filters on a tag and lists each task with its tags", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });

  const response = await get(`/api/tasks?tagId=${bugTagId}`);

  expect(await response.json()).toMatchObject([
    { id: invoiceTaskId, tags: [{ id: bugTagId, name: "bug" }] },
  ]);
});

test("GET /api/tasks answers 404 for a tag that does not exist", async () => {
  const response = await get("/api/tasks?tagId=42");

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Tag 42 does not exist" });
});

test("GET /api/tasks filters on one of several statuses, given once or several times", async () => {
  const one = await get("/api/tasks?anyOfStatuses=DONE");
  const several = await get("/api/tasks?anyOfStatuses=DONE&anyOfStatuses=NEXT");

  expect(await one.json()).toMatchObject([{ id: cleanupTaskId }]);
  expect(await several.json()).toMatchObject([
    { id: cleanupTaskId },
    { id: invoiceTaskId },
    { title: "Write the quarterly report" },
  ]);
});

test("GET /api/tasks filters on one of several projects, no-project standing for the tasks without one", async () => {
  const withoutProject = await get("/api/tasks?anyOfProjectIds=no-project");
  const withOrWithoutProject = await get(
    `/api/tasks?archived=false&anyOfProjectIds=no-project&anyOfProjectIds=${billingProjectId}`,
  );

  expect(await withoutProject.json()).toMatchObject([{ title: "Write the quarterly report" }]);
  expect(await withOrWithoutProject.json()).toMatchObject([
    { id: invoiceTaskId },
    { title: "Write the quarterly report" },
  ]);
});

test("GET /api/tasks filters on one of several tags, no-tag standing for the tasks without one", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  const urgentTagId = createTag(database, { actorId: ACTOR_ID, name: "urgent" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });
  assignTag(database, { actorId: ACTOR_ID, taskId: cleanupTaskId, tagId: urgentTagId });

  const withTags = await get(`/api/tasks?anyOfTagIds=${bugTagId}&anyOfTagIds=${urgentTagId}`);
  const withoutTag = await get("/api/tasks?anyOfTagIds=no-tag");
  const withOrWithoutTag = await get(`/api/tasks?anyOfTagIds=no-tag&anyOfTagIds=${bugTagId}`);

  expect(await withTags.json()).toMatchObject([{ id: cleanupTaskId }, { id: invoiceTaskId }]);
  expect(await withoutTag.json()).toMatchObject([{ title: "Write the quarterly report" }]);
  expect(await withOrWithoutTag.json()).toMatchObject([
    { id: invoiceTaskId },
    { title: "Write the quarterly report" },
  ]);
});

test("GET /api/tasks filters on the number of a pull request", async () => {
  const releaseTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Release the website",
    links: ["https://github.com/acme/website/pull/12"],
  });

  const response = await get("/api/tasks?pullRequestNumber=12");

  expect(await response.json()).toMatchObject([{ id: releaseTaskId }]);
});

test("GET /api/tasks filters on the words of a query", async () => {
  const response = await get("/api/tasks?query=invoice%20old&archived=true");

  expect(await response.json()).toMatchObject([{ id: cleanupTaskId }]);
});

test("GET /api/tasks filters on the tasks with subtasks and groups the subtasks by parent task", async () => {
  const subtaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Test the export",
    status: "DONE",
    parentTaskId: invoiceTaskId,
  });
  async function listedIds(query: string): Promise<number[]> {
    const listedTasks: { id: number }[] = await (await get(`/api/tasks?${query}`)).json();
    return listedTasks.map((task) => task.id);
  }

  expect(await listedIds("hasSubtasks=true")).toEqual([invoiceTaskId]);
  expect(await listedIds("")).toContain(subtaskId);
  expect(await listedIds("groupedByParentTask=true")).not.toContain(subtaskId);
  expect((await get("/api/tasks?groupedByParentTask=1")).status).toBe(400);
});

test("GET /api/tasks/:id gives a parent task with its subtasks and their progress", async () => {
  const subtaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Test the export",
    status: "DONE",
    parentTaskId: invoiceTaskId,
  });

  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();

  expect(task).toMatchObject({
    parentTask: null,
    subtaskProgress: { done: 1, total: 1 },
    subtasks: [
      {
        id: subtaskId,
        parentTask: { id: invoiceTaskId, title: "Fix the invoice export", status: "NEXT" },
        subtaskProgress: null,
      },
    ],
  });
});

test("GET /api/tasks sorts the tasks and keeps the first ones of the sorting", async () => {
  const response = await get("/api/tasks?sorting=title&limit=2");

  expect(await response.json()).toMatchObject([
    { title: "Clean up old invoices" },
    { title: "Fix the invoice export" },
  ]);
});

test("GET /api/tasks answers 400 for a sorting, a limit or a value of a filter it does not know", async () => {
  expect((await get("/api/tasks?sorting=priority")).status).toBe(400);
  expect((await get("/api/tasks?limit=0")).status).toBe(400);
  expect((await get("/api/tasks?anyOfStatuses=LATER")).status).toBe(400);
  expect((await get("/api/tasks?anyOfProjectIds=later")).status).toBe(400);
  expect((await get("/api/tasks?anyOfTagIds=bug")).status).toBe(400);
  expect((await get("/api/tasks?pullRequestNumber=0")).status).toBe(400);
  expect((await get("/api/tasks?pullRequestNumber=abc")).status).toBe(400);
  expect((await get("/api/tasks?query=%20")).status).toBe(400);
});

test("GET /api/tasks filters on the date of the last modification", async () => {
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, {
    actorId: ACTOR_ID,
    taskId: cleanupTaskId,
    title: "Clean up all old invoices",
  });

  const response = await get("/api/tasks?updatedSince=2026-11-02T00:00:00Z");

  expect(await response.json()).toMatchObject([{ id: cleanupTaskId }]);
});

test("GET /api/tasks lists each task with its project", async () => {
  const response = await get(`/api/tasks?projectId=${billingProjectId}&archived=false`);

  expect(await response.json()).toMatchObject([
    {
      id: invoiceTaskId,
      project: { id: billingProjectId, name: "billing" },
    },
  ]);
});

test.each([
  ["an unknown archived value", "archived=maybe"],
  ["a project name", "projectId=billing"],
  ["a tag name", "tagId=bug"],
  ["a date without a time zone", "updatedSince=2026-11-02T00:00:00"],
])("GET /api/tasks rejects %s", async (_filterForm, query) => {
  const response = await get(`/api/tasks?${query}`);

  expect(response.status).toBe(400);
});

test("GET /api/tasks/:id returns the whole task", async () => {
  const response = await get(`/api/tasks/${invoiceTaskId}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    id: invoiceTaskId,
    title: "Fix the invoice export",
    project: { id: billingProjectId, name: "billing" },
  });
});

test("GET /api/tasks/:id answers 404 for a task that does not exist", async () => {
  const response = await get("/api/tasks/42");

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Task 42 does not exist" });
});

test("POST /api/tasks creates a task in the name of the client actor", async () => {
  const response = await postTask({
    title: "Send the reminders",
    status: "IN_PROGRESS",
    projectId: billingProjectId,
  });

  expect(response.status).toBe(201);
  const { id: createdTaskId } = await response.json();
  const task = await (await get(`/api/tasks/${createdTaskId}`)).json();
  expect(task).toMatchObject({
    title: "Send the reminders",
    status: "IN_PROGRESS",
    project: { id: billingProjectId, name: "billing" },
  });
  expect(actorIdsThatChangedTask(database, createdTaskId)).toEqual(["client"]);
});

test("POST /api/tasks creates a task from its title alone, in the backlog and without a project", async () => {
  const response = await postTask({ title: "Send the reminders" });

  expect(response.status).toBe(201);
  const { id: createdTaskId } = await response.json();
  const task = await (await get(`/api/tasks/${createdTaskId}`)).json();
  expect(task).toMatchObject({
    title: "Send the reminders",
    description: null,
    status: "BACKLOG",
    project: null,
    tags: [],
  });
});

test("POST /api/tasks creates a task with its links", async () => {
  const response = await postTask({
    title: "Export the invoices",
    links: ["https://acme.atlassian.net/browse/APP-9"],
  });

  expect(response.status).toBe(201);
  const { id: createdTaskId } = await response.json();
  const task = await (await get(`/api/tasks/${createdTaskId}`)).json();
  expect(task.links).toEqual(["https://acme.atlassian.net/browse/APP-9"]);
});

test("POST /api/tasks answers 404 for a project that does not exist and 400 for an invalid task", async () => {
  const unknownProject = await postTask({ title: "Send the reminders", projectId: 9999 });
  const emptyTitle = await postTask({ title: "" });
  const otherField = await postTask({
    title: "Send the reminders",
    description: "Before the end of the month.",
  });

  expect(unknownProject.status).toBe(404);
  expect(emptyTitle.status).toBe(400);
  expect(otherField.status).toBe(400);
  expect(await (await get("/api/tasks?archived=false")).json()).toHaveLength(2);
});

test("POST /api/tasks creates a subtask in the project of its parent task", async () => {
  const response = await postTask({ title: "Test the export", parentTaskId: invoiceTaskId });

  expect(response.status).toBe(201);
  const { id: subtaskId } = await response.json();
  expect(parentTaskIdOf(subtaskId)).toBe(invoiceTaskId);
  expect(getTask(database, { taskId: subtaskId }).project).toMatchObject({ id: billingProjectId });
});

test("POST /api/tasks answers 404 for a parent task that does not exist and 409 for a subtask", async () => {
  const subtaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Test the export",
    parentTaskId: invoiceTaskId,
  });

  const unknownParentTask = await postTask({ title: "Send the reminders", parentTaskId: 9999 });
  const secondLevel = await postTask({ title: "Send the reminders", parentTaskId: subtaskId });

  expect(unknownParentTask.status).toBe(404);
  expect(secondLevel.status).toBe(409);
});

test("PUT /api/tasks/:id/parent-task makes the task a subtask in the name of the client actor", async () => {
  const response = await putTaskParentTask(cleanupTaskId, { parentTaskId: invoiceTaskId });

  expect(response.status).toBe(204);
  expect(parentTaskIdOf(cleanupTaskId)).toBe(invoiceTaskId);
  expect(actorIdsThatChangedTask(database, cleanupTaskId)).toContain("client");
});

test("PUT /api/tasks/:id/parent-task answers 404 for a task that does not exist and 400 without a parent task", async () => {
  const unknownTask = await putTaskParentTask(9999, { parentTaskId: invoiceTaskId });
  const unknownParentTask = await putTaskParentTask(invoiceTaskId, { parentTaskId: 9999 });
  const missingParentTask = await putTaskParentTask(invoiceTaskId, {});

  expect(unknownTask.status).toBe(404);
  expect(unknownParentTask.status).toBe(404);
  expect(missingParentTask.status).toBe(400);
});

test("PUT /api/tasks/:id/parent-task answers 409 for the task itself and for a second level, both ways", async () => {
  await putTaskParentTask(cleanupTaskId, { parentTaskId: invoiceTaskId });
  const otherTaskId = createTask(database, { actorId: ACTOR_ID, title: "Send the reminders" });

  const itself = await putTaskParentTask(otherTaskId, { parentTaskId: otherTaskId });
  const underSubtask = await putTaskParentTask(otherTaskId, { parentTaskId: cleanupTaskId });
  const withSubtasks = await putTaskParentTask(invoiceTaskId, { parentTaskId: otherTaskId });

  expect(itself.status).toBe(409);
  expect(underSubtask.status).toBe(409);
  expect(withSubtasks.status).toBe(409);
  expect(parentTaskIdOf(otherTaskId)).toBeNull();
  expect(parentTaskIdOf(invoiceTaskId)).toBeNull();
});

test("DELETE /api/tasks/:id/parent-task takes the subtask out of its parent task in the name of the client actor", async () => {
  await putTaskParentTask(cleanupTaskId, { parentTaskId: invoiceTaskId });

  const response = await deleteTaskParentTask(cleanupTaskId);

  expect(response.status).toBe(204);
  expect(parentTaskIdOf(cleanupTaskId)).toBeNull();
  expect(actorIdsThatChangedTask(database, cleanupTaskId)).toContain("client");
});

test("DELETE /api/tasks/:id/parent-task answers 404 for a task that does not exist", async () => {
  const response = await deleteTaskParentTask(9999);

  expect(response.status).toBe(404);
});

test("PATCH /api/tasks/:id changes the status in the name of the client actor", async () => {
  const response = await patchTask(invoiceTaskId, { status: "BACKLOG" });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.status).toBe("BACKLOG");
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PATCH /api/tasks/:id renames the task in the name of the client actor", async () => {
  const response = await patchTask(invoiceTaskId, { title: "Fix the PDF invoice export" });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.title).toBe("Fix the PDF invoice export");
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PATCH /api/tasks/:id writes and removes the description in the name of the client actor", async () => {
  const writing = await patchTask(cleanupTaskId, { description: "Remove the unused exports." });
  const describedTask = await (await get(`/api/tasks/${cleanupTaskId}`)).json();
  const removing = await patchTask(cleanupTaskId, { description: null });
  const undescribedTask = await (await get(`/api/tasks/${cleanupTaskId}`)).json();

  expect(writing.status).toBe(204);
  expect(describedTask.description).toBe("Remove the unused exports.");
  expect(removing.status).toBe(204);
  expect(undescribedTask.description).toBeNull();
  expect(actorIdsThatChangedTask(database, cleanupTaskId)).toContain("client");
});

test("PATCH /api/tasks/:id writes and removes the date a task waits for in the name of the client actor", async () => {
  await patchTask(invoiceTaskId, { status: "WAITING" });

  const writing = await patchTask(invoiceTaskId, {
    waitingFor: { kind: "date", date: "2026-11-02" },
  });
  const waitingTask = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  const removing = await patchTask(invoiceTaskId, { waitingFor: null });
  const clearedTask = await (await get(`/api/tasks/${invoiceTaskId}`)).json();

  expect(writing.status).toBe(204);
  expect(waitingTask.waitingFor).toEqual({
    kind: "date",
    date: "2026-11-02",
    isFulfilled: false,
  });
  expect(removing.status).toBe(204);
  expect(clearedTask.waitingFor).toBeNull();
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PATCH /api/tasks/:id answers 409 for a date given to a task that does not wait and 400 for an invalid one", async () => {
  const notWaiting = await patchTask(invoiceTaskId, {
    waitingFor: { kind: "date", date: "2026-11-02" },
  });
  const unknownDay = await patchTask(invoiceTaskId, {
    status: "WAITING",
    waitingFor: { kind: "date", date: "2026-02-30" },
  });
  const computedField = await patchTask(invoiceTaskId, {
    status: "WAITING",
    waitingFor: { kind: "date", date: "2026-11-02", isFulfilled: true },
  });

  expect(notWaiting.status).toBe(409);
  expect(unknownDay.status).toBe(400);
  expect(computedField.status).toBe(400);
  expect(getTask(database, { taskId: invoiceTaskId }).status).toBe("NEXT");
});

test("PATCH /api/tasks/:id writes the tasks a task waits for, and answers 409 when it would wait for itself and 404 for an unknown one", async () => {
  const writing = await patchTask(invoiceTaskId, {
    status: "WAITING",
    waitingFor: { kind: "tasks", taskIds: [cleanupTaskId] },
  });
  const waitingTask = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  const loop = await patchTask(cleanupTaskId, {
    status: "WAITING",
    waitingFor: { kind: "tasks", taskIds: [invoiceTaskId] },
  });
  const unknownTask = await patchTask(invoiceTaskId, {
    waitingFor: { kind: "tasks", taskIds: [999] },
  });
  const noTask = await patchTask(invoiceTaskId, { waitingFor: { kind: "tasks", taskIds: [] } });

  expect(writing.status).toBe(204);
  expect(waitingTask.waitingFor).toMatchObject({
    kind: "tasks",
    tasks: [{ id: cleanupTaskId, status: "DONE" }],
    isFulfilled: true,
  });
  expect(loop.status).toBe(409);
  expect(unknownTask.status).toBe(404);
  expect(noTask.status).toBe(400);
});

test("PATCH /api/tasks/:id records nothing when the status does not change", async () => {
  const response = await patchTask(invoiceTaskId, { status: "NEXT" });

  expect(response.status).toBe(204);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).not.toContain("client");
});

test("PATCH /api/tasks/:id answers 404 for a task that does not exist and 400 for an invalid change", async () => {
  const unknown = await patchTask(9999, { status: "IN_PROGRESS" });
  const otherField = await patchTask(invoiceTaskId, { projectId: billingProjectId });
  const emptyTitle = await patchTask(invoiceTaskId, { title: "" });
  const unknownStatus = await patchTask(invoiceTaskId, { status: "PAUSED" });

  expect(unknown.status).toBe(404);
  expect(otherField.status).toBe(400);
  expect(emptyTitle.status).toBe(400);
  expect(unknownStatus.status).toBe(400);
});

test("DELETE /api/tasks/:id deletes the task, which no list returns any longer", async () => {
  const response = await deleteTask(invoiceTaskId);

  expect(response.status).toBe(204);
  expect((await get(`/api/tasks/${invoiceTaskId}`)).status).toBe(404);
  const listedTasks: { id: number }[] = await (await get("/api/tasks")).json();
  expect(listedTasks.map((task) => task.id)).not.toContain(invoiceTaskId);
});

test("DELETE /api/tasks/:id answers 404 for a task that does not exist", async () => {
  const response = await deleteTask(9999);

  expect(response.status).toBe(404);
});

test("POST /api/getting-started-tasks creates the tasks with the address of the MCP server on the origin of the request", async () => {
  const databaseWithoutTask = openTestDatabase();

  const response = await postGettingStartedTasks(databaseWithoutTask, { locale: "en" });

  expect(response.status).toBe(204);
  const descriptions = listTasks(databaseWithoutTask, {}).map(
    (task) => getTask(databaseWithoutTask, { taskId: task.id }).description,
  );
  expect(descriptions).toHaveLength(3);
  expect(descriptions).toContainEqual(expect.stringContaining(`http://${TEST_HOST}/mcp`));
});

test("POST /api/getting-started-tasks refuses a language the interface does not have", async () => {
  const databaseWithoutTask = openTestDatabase();

  const response = await postGettingStartedTasks(databaseWithoutTask, { locale: "de" });

  expect(response.status).toBe(400);
  expect(listTasks(databaseWithoutTask, {})).toEqual([]);
});
