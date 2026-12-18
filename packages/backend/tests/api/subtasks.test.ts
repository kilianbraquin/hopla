import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addSubtask } from "../../src/actions/subtasks.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "../actions/actors-that-changed-task.ts";
import { TEST_HOST } from "../test-app.ts";
import { ACTOR_ID, openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let app: SampleApi["app"];
let get: SampleApi["get"];
let database: Database;
let invoiceTaskId: number;

async function patchSubtask(subtaskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/subtasks/${subtaskId}`, {
    method: "PATCH",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function postSubtask(taskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/subtasks`, {
    method: "POST",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function putSubtaskPosition(subtaskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/subtasks/${subtaskId}/position`, {
    method: "PUT",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function deleteSubtask(subtaskId: number): Promise<Response> {
  return app.request(`/api/subtasks/${subtaskId}`, {
    method: "DELETE",
    headers: { host: TEST_HOST },
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ app, get, database, invoiceTaskId } = openApiWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("PATCH /api/subtasks/:id checks and unchecks a subtask in the name of the client actor", async () => {
  const subtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });

  const checking = await patchSubtask(subtaskId, { checked: true });
  const checkedTask = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  const unchecking = await patchSubtask(subtaskId, { checked: false });
  const uncheckedTask = await (await get(`/api/tasks/${invoiceTaskId}`)).json();

  expect(checking.status).toBe(204);
  expect(checkedTask.subtasks).toMatchObject([{ id: subtaskId, checked: true }]);
  expect(unchecking.status).toBe(204);
  expect(uncheckedTask.subtasks).toMatchObject([{ id: subtaskId, checked: false }]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PATCH /api/subtasks/:id answers 404 for a subtask that does not exist and 400 for another field", async () => {
  const subtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });

  const unknown = await patchSubtask(9999, { checked: true });
  const otherField = await patchSubtask(subtaskId, { position: 0 });
  const emptyTitle = await patchSubtask(subtaskId, { title: "" });

  expect(unknown.status).toBe(404);
  expect(otherField.status).toBe(400);
  expect(emptyTitle.status).toBe(400);
});

test("PATCH /api/subtasks/:id renames a subtask in the name of the client actor", async () => {
  const subtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });

  const response = await patchSubtask(subtaskId, { title: "Reproduce the export bug" });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.subtasks).toMatchObject([{ id: subtaskId, title: "Reproduce the export bug" }]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("POST /api/tasks/:id/subtasks adds a subtask after the others in the name of the client actor", async () => {
  const firstSubtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });

  const response = await postSubtask(invoiceTaskId, { title: "Write a regression test" });

  expect(response.status).toBe(201);
  const { id: addedSubtaskId } = await response.json();
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.subtasks).toMatchObject([
    { id: firstSubtaskId, title: "Reproduce the bug" },
    { id: addedSubtaskId, title: "Write a regression test", checked: false },
  ]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("POST /api/tasks/:id/subtasks answers 404 for a task that does not exist and 400 for an invalid subtask", async () => {
  const unknown = await postSubtask(9999, { title: "Write a regression test" });
  const emptyTitle = await postSubtask(invoiceTaskId, { title: "" });
  const otherField = await postSubtask(invoiceTaskId, {
    title: "Write a regression test",
    position: 0,
  });

  expect(unknown.status).toBe(404);
  expect(emptyTitle.status).toBe(400);
  expect(otherField.status).toBe(400);
});

test("PUT /api/subtasks/:id/position moves a subtask among the subtasks of its task in the name of the client actor", async () => {
  const reproduceSubtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });
  const testSubtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Write a regression test",
  });

  const response = await putSubtaskPosition(testSubtaskId, { position: 0 });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.subtasks).toMatchObject([{ id: testSubtaskId }, { id: reproduceSubtaskId }]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PUT /api/subtasks/:id/position answers 404 for a subtask that does not exist and 400 for a position out of range", async () => {
  const reproduceSubtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });
  const testSubtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Write a regression test",
  });

  const unknownSubtask = await putSubtaskPosition(9999, { position: 0 });
  const positionPastTheLast = await putSubtaskPosition(reproduceSubtaskId, { position: 2 });
  const negativePosition = await putSubtaskPosition(testSubtaskId, { position: -1 });
  const missingPosition = await putSubtaskPosition(testSubtaskId, {});

  expect(unknownSubtask.status).toBe(404);
  expect(positionPastTheLast.status).toBe(400);
  expect(negativePosition.status).toBe(400);
  expect(missingPosition.status).toBe(400);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.subtasks).toMatchObject([{ id: reproduceSubtaskId }, { id: testSubtaskId }]);
});

test("DELETE /api/subtasks/:id removes a subtask in the name of the client actor", async () => {
  const subtaskId = addSubtask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    title: "Reproduce the bug",
  });

  const response = await deleteSubtask(subtaskId);

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.subtasks).toEqual([]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("DELETE /api/subtasks/:id answers 404 for a subtask that does not exist", async () => {
  const response = await deleteSubtask(9999);

  expect(response.status).toBe(404);
});
