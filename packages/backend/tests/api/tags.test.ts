import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { assignTag, createTag } from "../../src/actions/tags.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "../actions/actors-that-changed-task.ts";
import { TEST_HOST } from "../test-app.ts";
import { ACTOR_ID, openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let app: SampleApi["app"];
let get: SampleApi["get"];
let database: Database;
let invoiceTaskId: number;
let cleanupTaskId: number;

async function requestTaskTag(
  method: "PUT" | "DELETE",
  taskId: number,
  tagId: number,
): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/tags/${tagId}`, {
    method,
    headers: { host: TEST_HOST },
  });
}

async function postTag(body: unknown): Promise<Response> {
  return app.request("/api/tags", {
    method: "POST",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function patchTag(tagId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tags/${tagId}`, {
    method: "PATCH",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function putTagPosition(tagId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tags/${tagId}/position`, {
    method: "PUT",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function deleteTag(tagId: number): Promise<Response> {
  return app.request(`/api/tags/${tagId}`, { method: "DELETE", headers: { host: TEST_HOST } });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ app, get, database, invoiceTaskId, cleanupTaskId } = openApiWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("GET /api/tags lists the tags with the number of the active tasks that carry them", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  const urgentTagId = createTag(database, { actorId: ACTOR_ID, name: "urgent" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });
  assignTag(database, { actorId: ACTOR_ID, taskId: cleanupTaskId, tagId: bugTagId });

  const response = await get("/api/tags");

  expect(await response.json()).toEqual([
    { id: bugTagId, name: "bug", activeTaskCount: 1 },
    { id: urgentTagId, name: "urgent", activeTaskCount: 0 },
  ]);
});

test("POST /api/tags creates a tag with its name trimmed", async () => {
  const response = await postTag({ name: "  bug " });

  expect(response.status).toBe(201);
  const { id: bugTagId } = await response.json();
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([{ id: bugTagId, name: "bug", activeTaskCount: 0 }]);
});

test("POST /api/tags answers 409 for the name of another tag and creates nothing", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });

  const response = await postTag({ name: "bug" });

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: `Tag ${bugTagId} is already named "bug"` });
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([{ id: bugTagId, name: "bug", activeTaskCount: 0 }]);
});

test("POST /api/tags answers 400 for an invalid tag and creates nothing", async () => {
  const missingName = await postTag({});
  const emptyName = await postTag({ name: "" });
  const blankName = await postTag({ name: "  " });
  const otherField = await postTag({ name: "bug", actorId: "agent-00000001" });

  expect(missingName.status).toBe(400);
  expect(emptyName.status).toBe(400);
  expect(blankName.status).toBe(400);
  expect(otherField.status).toBe(400);
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([]);
});

test("PATCH /api/tags/:id renames the tag, which its tasks show", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });

  const response = await patchTag(bugTagId, { name: " defect " });

  expect(response.status).toBe(204);
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([{ id: bugTagId, name: "defect", activeTaskCount: 1 }]);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.tags).toEqual([{ id: bugTagId, name: "defect" }]);
});

test("PATCH /api/tags/:id accepts the name the tag already has", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });

  const response = await patchTag(bugTagId, { name: "bug" });

  expect(response.status).toBe(204);
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([{ id: bugTagId, name: "bug", activeTaskCount: 0 }]);
});

test("PATCH /api/tags/:id answers 409 for the name of another tag and renames nothing", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  const defectTagId = createTag(database, { actorId: ACTOR_ID, name: "defect" });

  const response = await patchTag(defectTagId, { name: "bug" });

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: `Tag ${bugTagId} is already named "bug"` });
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([
    { id: bugTagId, name: "bug", activeTaskCount: 0 },
    { id: defectTagId, name: "defect", activeTaskCount: 0 },
  ]);
});

test("PATCH /api/tags/:id answers 404 for a tag that does not exist and 400 for an invalid change", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });

  const unknownTag = await patchTag(9999, { name: "defect" });
  const missingName = await patchTag(bugTagId, {});
  const emptyName = await patchTag(bugTagId, { name: "" });
  const otherField = await patchTag(bugTagId, { name: "defect", id: 2 });

  expect(unknownTag.status).toBe(404);
  expect(await unknownTag.json()).toEqual({ error: "Tag 9999 does not exist" });
  expect(missingName.status).toBe(400);
  expect(emptyName.status).toBe(400);
  expect(otherField.status).toBe(400);
  const tags = await (await get("/api/tags")).json();
  expect(tags).toEqual([{ id: bugTagId, name: "bug", activeTaskCount: 0 }]);
});

test("PUT /api/tags/:id/position moves the tag in the list of tags", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  const urgentTagId = createTag(database, { actorId: ACTOR_ID, name: "urgent" });

  const response = await putTagPosition(urgentTagId, { position: 0 });

  expect(response.status).toBe(204);
  expect(await (await get("/api/tags")).json()).toEqual([
    { id: urgentTagId, name: "urgent", activeTaskCount: 0 },
    { id: bugTagId, name: "bug", activeTaskCount: 0 },
  ]);
});

test("PUT /api/tags/:id/position answers 404 for a tag that does not exist and 400 for a position out of range", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  const urgentTagId = createTag(database, { actorId: ACTOR_ID, name: "urgent" });

  const unknownTag = await putTagPosition(9999, { position: 0 });
  const positionPastTheLast = await putTagPosition(bugTagId, { position: 2 });
  const negativePosition = await putTagPosition(urgentTagId, { position: -1 });
  const missingPosition = await putTagPosition(urgentTagId, {});

  expect(unknownTag.status).toBe(404);
  expect(positionPastTheLast.status).toBe(400);
  expect(negativePosition.status).toBe(400);
  expect(missingPosition.status).toBe(400);
  expect(await (await get("/api/tags")).json()).toEqual([
    { id: bugTagId, name: "bug", activeTaskCount: 0 },
    { id: urgentTagId, name: "urgent", activeTaskCount: 0 },
  ]);
});

test("DELETE /api/tags/:id deletes the tag and takes it off its tasks", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });

  const response = await deleteTag(bugTagId);

  expect(response.status).toBe(204);
  expect(await (await get("/api/tags")).json()).toEqual([]);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.tags).toEqual([]);
});

test("DELETE /api/tags/:id answers 404 for a tag that does not exist", async () => {
  const response = await deleteTag(9999);

  expect(response.status).toBe(404);
});

test("PUT /api/tasks/:id/tags/:tagId puts the tag on the task in the name of the client actor", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });

  const response = await requestTaskTag("PUT", invoiceTaskId, bugTagId);

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.tags).toEqual([{ id: bugTagId, name: "bug" }]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PUT /api/tasks/:id/tags/:tagId records nothing when the task already carries the tag", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });
  const response = await requestTaskTag("PUT", invoiceTaskId, bugTagId);

  expect(response.status).toBe(204);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).not.toContain("client");
});

test("DELETE /api/tasks/:id/tags/:tagId takes the tag off the task in the name of the client actor", async () => {
  const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });
  assignTag(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, tagId: bugTagId });

  const response = await requestTaskTag("DELETE", invoiceTaskId, bugTagId);

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.tags).toEqual([]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test.each(["PUT", "DELETE"] as const)(
  "%s /api/tasks/:id/tags/:tagId answers 404 for a task or a tag that does not exist",
  async (method) => {
    const bugTagId = createTag(database, { actorId: ACTOR_ID, name: "bug" });

    const unknownTask = await requestTaskTag(method, 9999, bugTagId);
    const unknownTag = await requestTaskTag(method, invoiceTaskId, 9999);

    expect(unknownTask.status).toBe(404);
    expect(unknownTag.status).toBe(404);
    expect(await unknownTag.json()).toEqual({ error: "Tag 9999 does not exist" });
  },
);
