import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { addLink } from "../../src/actions/links.ts";
import { createTag } from "../../src/actions/tags.ts";
import { findTasks } from "../../src/actions/search-queries.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import {
  ids,
  insertTasksBeyondSqliteVariableLimit,
  openDatabaseWithSampleTasks,
  TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT,
} from "./sample-tasks.ts";

let database: Database;
let reportTaskId: number;
let invoiceTaskId: number;
let cleanupTaskId: number;
let billingProjectId: number;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ database, billingProjectId, reportTaskId, invoiceTaskId, cleanupTaskId } =
    openDatabaseWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("a task is found by the key of its ticket link, whatever the case", () => {
  expect(ids(findTasks(database, { query: "proj-7" }))).toEqual([reportTaskId]);
});

test("a task is found by a part of its title, archived tasks included", () => {
  expect(ids(findTasks(database, { query: "INVOICE" }))).toEqual([cleanupTaskId, invoiceTaskId]);
});

test("a task is found by a part of its title, whatever the case and the accents of either", () => {
  const pinningTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Épingler la tâche",
  });

  expect(ids(findTasks(database, { query: "épingler" }))).toEqual([pinningTaskId]);
  expect(ids(findTasks(database, { query: "TÂCHE" }))).toEqual([pinningTaskId]);
  expect(ids(findTasks(database, { query: "epingler" }))).toEqual([pinningTaskId]);
  expect(ids(findTasks(database, { query: "éxport" }))).toEqual([invoiceTaskId]);
});

test("a task is found by the words of its title, whatever their order", () => {
  expect(ids(findTasks(database, { query: "export  invoice" }))).toEqual([invoiceTaskId]);
});

test("a task is found by a word of its title and a word of one of its links", () => {
  expect(ids(findTasks(database, { query: "report PROJ-7" }))).toEqual([reportTaskId]);
});

test("a task that has only some of the words of a search is not found", () => {
  expect(findTasks(database, { query: "report invoice" })).toEqual([]);
  expect(findTasks(database, { query: "invoice PROJ-7" })).toEqual([]);
});

test("a task is found by the URL of one of its links", () => {
  expect(ids(findTasks(database, { query: "https://github.com/acme/app/pull/12" }))).toEqual([
    invoiceTaskId,
  ]);
});

test.each([
  ["ends with a slash", "https://acme.atlassian.net/browse/PROJ-123/"],
  ["has a query string", "https://acme.atlassian.net/browse/PROJ-123?focusedCommentId=42"],
  ["is a board URL", "https://acme.atlassian.net/jira/boards/7?selectedIssue=PROJ-123"],
])("a task is found by the key of its ticket when the link %s", (_linkForm, url) => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Add magic link sign-in",
    links: [url],
  });

  expect(ids(findTasks(database, { query: "PROJ-123" }))).toEqual([taskId]);
});

test("a ticket key does not match a longer key that contains it", () => {
  createTask(database, {
    actorId: "agent-00000001",
    title: "Add magic link sign-in",
    links: [
      "https://acme.atlassian.net/browse/PROJ-1234",
      "https://acme.atlassian.net/browse/XPROJ-123",
    ],
  });

  expect(findTasks(database, { query: "PROJ-123" })).toEqual([]);
});

test("a task is found by a part of the URL of a link, made of whole words", () => {
  expect(ids(findTasks(database, { query: "acme/app/pull/12" }))).toEqual([invoiceTaskId]);
  expect(findTasks(database, { query: "acme/app/pull/1" })).toEqual([]);
});

test("the characters of a search are matched as they are in the URL of a link", () => {
  expect(findTasks(database, { query: "app.pull" })).toEqual([]);
});

test("a task is found by its reference, whatever the case and its status", () => {
  expect(ids(findTasks(database, { query: `Hopla#${invoiceTaskId}` }))).toEqual([invoiceTaskId]);
  expect(ids(findTasks(database, { query: `hopla#${cleanupTaskId}` }))).toEqual([cleanupTaskId]);
});

test("a reference to a task that does not exist returns nothing", () => {
  expect(findTasks(database, { query: "Hopla#42" })).toEqual([]);
});

test("a reference inside a longer search is searched as text", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: `Follow up on Hopla#${reportTaskId}`,
  });

  expect(ids(findTasks(database, { query: `on Hopla#${reportTaskId}` }))).toEqual([taskId]);
});

test("a task matched by its title and by a link is found once", () => {
  addLink(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    url: "https://docs.example.com/quarterly-figures",
  });

  expect(ids(findTasks(database, { query: "quarterly" }))).toEqual([reportTaskId]);
});

test("more tasks than a query of SQLite takes variables are found", () => {
  const urgentTagId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  insertTasksBeyondSqliteVariableLimit(database, {
    projectId: billingProjectId,
    tagId: urgentTagId,
  });

  const foundTasks = findTasks(database, {
    query: "certificate",
    limit: TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT,
  });
  expect(foundTasks).toHaveLength(TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT);
  expect(foundTasks.at(-1)).toMatchObject({
    title: "Renew certificate 1",
    links: ["https://certificates.example.com/Renew-certificate-1"],
  });
});

test("at most 20 tasks are found unless a limit is given, the most recently modified first", () => {
  const taskIds = Array.from({ length: 21 }, (_, index) => {
    vi.advanceTimersByTime(1000);
    return createTask(database, { actorId: "agent-00000001", title: `Renew certificate ${index}` });
  });

  expect(ids(findTasks(database, { query: "certificate" }))).toEqual(
    taskIds.toReversed().slice(0, 20),
  );
  expect(ids(findTasks(database, { query: "certificate", limit: 2 }))).toEqual(
    taskIds.toReversed().slice(0, 2),
  );
});

test("a search without a match returns nothing", () => {
  expect(findTasks(database, { query: "PROJ-8" })).toEqual([]);
});
