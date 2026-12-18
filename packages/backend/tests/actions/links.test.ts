import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import { LinkAlreadyExistsError, LinkNotFoundError } from "../../src/actions/errors.ts";
import { addLink, removeLink, updateLink } from "../../src/actions/links.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";
import { openTestDatabase } from "../test-database.ts";

const PULL_REQUEST_URL = "https://github.com/acme/app/pull/12";
const NEXT_PULL_REQUEST_URL = "https://github.com/acme/app/pull/13";
const DESIGN_URL = "https://www.figma.com/design/abc/Checkout";

let database: Database;
let taskId: number;

beforeEach(() => {
  database = openTestDatabase();
  taskId = createTask(database, { actorId: "agent-00000001", title: "Ship the feature" });
});

test("a link is added and recorded with the actor id", () => {
  addLink(database, { actorId: "agent-00000002", taskId, url: PULL_REQUEST_URL });

  expect(getTask(database, { taskId }).links).toEqual([PULL_REQUEST_URL]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("adding a link the task already has records no change", () => {
  addLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL });

  addLink(database, { actorId: "agent-00000002", taskId, url: PULL_REQUEST_URL });

  expect(getTask(database, { taskId }).links).toEqual([PULL_REQUEST_URL]);
  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a link is removed and recorded with the actor id", () => {
  addLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL });

  removeLink(database, { actorId: "agent-00000002", taskId, url: PULL_REQUEST_URL });

  expect(getTask(database, { taskId }).links).toEqual([]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("removing a link the task does not have fails", () => {
  expect(() =>
    removeLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL }),
  ).toThrow(LinkNotFoundError);
});

test("the URL of a link is replaced in place and recorded with the actor id", () => {
  addLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL });
  addLink(database, { actorId: "agent-00000001", taskId, url: DESIGN_URL });

  updateLink(database, {
    actorId: "agent-00000002",
    taskId,
    url: PULL_REQUEST_URL,
    newUrl: NEXT_PULL_REQUEST_URL,
  });

  expect(getTask(database, { taskId }).links).toEqual([NEXT_PULL_REQUEST_URL, DESIGN_URL]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("replacing the URL of a link by the same URL records no change", () => {
  addLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL });

  updateLink(database, {
    actorId: "agent-00000002",
    taskId,
    url: PULL_REQUEST_URL,
    newUrl: PULL_REQUEST_URL,
  });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("replacing the URL of a link the task does not have fails", () => {
  expect(() =>
    updateLink(database, {
      actorId: "agent-00000001",
      taskId,
      url: PULL_REQUEST_URL,
      newUrl: NEXT_PULL_REQUEST_URL,
    }),
  ).toThrow(LinkNotFoundError);
});

test("replacing the URL of a link by the URL of another link of the task fails", () => {
  addLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL });
  addLink(database, { actorId: "agent-00000001", taskId, url: DESIGN_URL });

  expect(() =>
    updateLink(database, {
      actorId: "agent-00000001",
      taskId,
      url: PULL_REQUEST_URL,
      newUrl: DESIGN_URL,
    }),
  ).toThrow(LinkAlreadyExistsError);
  expect(getTask(database, { taskId }).links).toEqual([PULL_REQUEST_URL, DESIGN_URL]);
});

test("a link must be a URL", () => {
  expect(() =>
    addLink(database, { actorId: "agent-00000001", taskId, url: "pull request 12" }),
  ).toThrow(ZodError);
});
