import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { CLIENT_ACTOR_ID } from "../../src/actions/actors.ts";
import { ActorNotFoundError, TaskNotFoundError } from "../../src/actions/errors.ts";
import { registerTaskActor } from "../../src/actions/task-actors.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import { createTask, deleteTask, updateTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { openTestDatabase } from "../test-database.ts";

const CREATED_AT = new Date("2026-11-01T09:00:00Z");
const LATER = new Date("2026-11-05T09:00:00Z");

let database: Database;
let taskId: number;

function actorsOf(taskId: number) {
  return getTask(database, { taskId }).actors.map(({ id, hasChangedTask, lastActivityAt }) => ({
    id,
    hasChangedTask,
    lastActivityAt,
  }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(CREATED_AT);
  database = openTestDatabase();
  taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });
});

afterEach(() => {
  vi.useRealTimers();
});

test("an actor registered on a task is among its actors, without having changed it", () => {
  vi.setSystemTime(LATER);
  registerTaskActor(database, { actorId: "agent-00000002", taskId });

  expect(actorsOf(taskId)).toEqual([
    { id: "agent-00000002", hasChangedTask: false, lastActivityAt: LATER },
    { id: "agent-00000001", hasChangedTask: true, lastActivityAt: CREATED_AT },
  ]);
});

test("an actor that changed a task keeps it when registered again, and is active since then", () => {
  vi.setSystemTime(LATER);
  registerTaskActor(database, { actorId: "agent-00000001", taskId });

  expect(actorsOf(taskId)).toEqual([
    { id: "agent-00000001", hasChangedTask: true, lastActivityAt: LATER },
  ]);
});

test("an actor registered on a task has changed it once it writes to it", () => {
  registerTaskActor(database, { actorId: "agent-00000002", taskId });
  vi.setSystemTime(LATER);
  updateTask(database, { actorId: "agent-00000002", taskId, status: "IN_PROGRESS" });

  expect(actorsOf(taskId)).toEqual([
    { id: "agent-00000002", hasChangedTask: true, lastActivityAt: LATER },
    { id: "agent-00000001", hasChangedTask: true, lastActivityAt: CREATED_AT },
  ]);
});

test("the user of the client is an actor of the tasks they change", () => {
  updateTask(database, { actorId: CLIENT_ACTOR_ID, taskId, status: "IN_PROGRESS" });

  expect(actorsOf(taskId)).toContainEqual({
    id: CLIENT_ACTOR_ID,
    hasChangedTask: true,
    lastActivityAt: CREATED_AT,
  });
});

test("registering an actor on a task is not a change to it", () => {
  const { updatedAt } = getTask(database, { taskId });
  vi.setSystemTime(LATER);

  registerTaskActor(database, { actorId: "agent-00000002", taskId });

  expect(getTask(database, { taskId })).toMatchObject({ updatedAt });
});

test("an actor is registered on the task it names alone", () => {
  const otherTaskId = createTask(database, { actorId: "agent-00000001", title: "Zip the logs" });

  registerTaskActor(database, { actorId: "agent-00000002", taskId });

  expect(actorsOf(otherTaskId).map((actor) => actor.id)).toEqual(["agent-00000001"]);
});

test("an unknown actor and a task that does not exist are refused", () => {
  expect(() => registerTaskActor(database, { actorId: "my-actor", taskId })).toThrow(
    ActorNotFoundError,
  );
  expect(() => registerTaskActor(database, { actorId: "agent-00000002", taskId: 42 })).toThrow(
    TaskNotFoundError,
  );
});

test("a task is deleted with its actors", () => {
  registerTaskActor(database, { actorId: "agent-00000002", taskId });

  deleteTask(database, { actorId: CLIENT_ACTOR_ID, taskId });

  expect(database.$client.prepare("select count(*) as count from task_actors").get()).toEqual({
    count: 0,
  });
});
