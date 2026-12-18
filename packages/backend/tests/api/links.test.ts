import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addLink } from "../../src/actions/links.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "../actions/actors-that-changed-task.ts";
import { TEST_HOST } from "../test-app.ts";
import { ACTOR_ID, openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let app: SampleApi["app"];
let get: SampleApi["get"];
let database: Database;
let invoiceTaskId: number;
let cleanupTaskId: number;

const PULL_REQUEST_URL = "https://github.com/acme/app/pull/12";
const NEXT_PULL_REQUEST_URL = "https://github.com/acme/app/pull/13";

async function requestLinks(method: string, taskId: number, body: unknown): Promise<Response> {
  return app.request(`/api/tasks/${taskId}/links`, {
    method,
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ app, get, database, invoiceTaskId, cleanupTaskId } = openApiWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("POST /api/tasks/:id/links adds a link in the name of the client actor", async () => {
  const response = await requestLinks("POST", invoiceTaskId, { url: PULL_REQUEST_URL });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.links).toEqual([PULL_REQUEST_URL]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("POST /api/tasks/:id/links answers 404 for a task that does not exist and 400 for an invalid URL", async () => {
  const unknown = await requestLinks("POST", 9999, { url: PULL_REQUEST_URL });
  const invalidUrl = await requestLinks("POST", invoiceTaskId, { url: "pull request 12" });

  expect(unknown.status).toBe(404);
  expect(invalidUrl.status).toBe(400);
});

test("PATCH /api/tasks/:id/links replaces the URL of a link in the name of the client actor", async () => {
  addLink(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, url: PULL_REQUEST_URL });

  const response = await requestLinks("PATCH", invoiceTaskId, {
    url: PULL_REQUEST_URL,
    newUrl: NEXT_PULL_REQUEST_URL,
  });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.links).toEqual([NEXT_PULL_REQUEST_URL]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("PATCH /api/tasks/:id/links answers 404 for a link the task does not have and 409 for a URL it already has", async () => {
  addLink(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, url: PULL_REQUEST_URL });
  addLink(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, url: NEXT_PULL_REQUEST_URL });

  const unknownLink = await requestLinks("PATCH", cleanupTaskId, {
    url: PULL_REQUEST_URL,
    newUrl: NEXT_PULL_REQUEST_URL,
  });
  const duplicate = await requestLinks("PATCH", invoiceTaskId, {
    url: PULL_REQUEST_URL,
    newUrl: NEXT_PULL_REQUEST_URL,
  });

  expect(unknownLink.status).toBe(404);
  expect(duplicate.status).toBe(409);
});

test("DELETE /api/tasks/:id/links removes a link in the name of the client actor", async () => {
  addLink(database, { actorId: ACTOR_ID, taskId: invoiceTaskId, url: PULL_REQUEST_URL });

  const response = await requestLinks("DELETE", invoiceTaskId, { url: PULL_REQUEST_URL });

  expect(response.status).toBe(204);
  const task = await (await get(`/api/tasks/${invoiceTaskId}`)).json();
  expect(task.links).toEqual([]);
  expect(actorIdsThatChangedTask(database, invoiceTaskId)).toContain("client");
});

test("DELETE /api/tasks/:id/links answers 404 for a link the task does not have", async () => {
  const response = await requestLinks("DELETE", invoiceTaskId, { url: PULL_REQUEST_URL });

  expect(response.status).toBe(404);
});
