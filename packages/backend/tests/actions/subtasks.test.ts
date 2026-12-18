import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import {
  SubtaskNotFoundError,
  SubtaskPositionOutOfRangeError,
  TaskNotFoundError,
} from "../../src/actions/errors.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import {
  addSubtask,
  addSubtasks,
  checkSubtask,
  moveSubtask,
  removeSubtask,
  renameSubtask,
  uncheckSubtask,
} from "../../src/actions/subtasks.ts";
import { createTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;
let taskId: number;

function subtaskTitles(): string[] {
  return getTask(database, { taskId }).subtasks.map((subtask) => subtask.title);
}

function subtaskId(title: string): number {
  const subtask = getTask(database, { taskId }).subtasks.find(
    (candidate) => candidate.title === title,
  );
  if (subtask === undefined) {
    throw new Error(`No subtask titled ${title}`);
  }
  return subtask.id;
}

beforeEach(() => {
  database = openTestDatabase();
  taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the feature",
    subtasks: ["Code", "Review", "Deploy"],
  });
});

test("a subtask is added at the end unless a position is given", () => {
  addSubtask(database, { actorId: "agent-00000001", taskId, title: "Announce" });
  addSubtask(database, { actorId: "agent-00000001", taskId, title: "Design", position: 0 });

  expect(subtaskTitles()).toEqual(["Design", "Code", "Review", "Deploy", "Announce"]);
  expect(getTask(database, { taskId }).subtasks.map((subtask) => subtask.position)).toEqual([
    0, 1, 2, 3, 4,
  ]);
});

test("adding a subtask is recorded with the actor id", () => {
  addSubtask(database, { actorId: "agent-00000002", taskId, title: "Announce" });

  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("several subtasks are added in the order given and recorded with the actor id", () => {
  const addedSubtasks = addSubtasks(database, {
    actorId: "agent-00000002",
    taskId,
    titles: ["Announce", "Monitor"],
  });

  expect(subtaskTitles()).toEqual(["Code", "Review", "Deploy", "Announce", "Monitor"]);
  expect(addedSubtasks).toEqual([
    { id: subtaskId("Announce"), title: "Announce" },
    { id: subtaskId("Monitor"), title: "Monitor" },
  ]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("several subtasks are added from a position and keep their order", () => {
  addSubtasks(database, {
    actorId: "agent-00000001",
    taskId,
    titles: ["Design", "Prototype"],
    position: 1,
  });

  expect(subtaskTitles()).toEqual(["Code", "Design", "Prototype", "Review", "Deploy"]);
  expect(getTask(database, { taskId }).subtasks.map((subtask) => subtask.position)).toEqual([
    0, 1, 2, 3, 4,
  ]);
});

test("subtasks that cannot all be added are not added at all", () => {
  expect(() =>
    addSubtasks(database, {
      actorId: "agent-00000001",
      taskId,
      titles: ["Announce", " "],
    }),
  ).toThrow(ZodError);
  expect(() =>
    addSubtasks(database, {
      actorId: "agent-00000001",
      taskId,
      titles: ["Announce"],
      position: 4,
    }),
  ).toThrow(SubtaskPositionOutOfRangeError);
  expect(() => addSubtasks(database, { actorId: "agent-00000001", taskId, titles: [] })).toThrow(
    ZodError,
  );
  expect(() =>
    addSubtasks(database, { actorId: "agent-00000001", taskId: 42, titles: ["Announce"] }),
  ).toThrow(TaskNotFoundError);

  expect(subtaskTitles()).toEqual(["Code", "Review", "Deploy"]);
});

test("subtasks are checked in any order and each check is recorded with the actor id", () => {
  checkSubtask(database, { actorId: "agent-00000002", subtaskId: subtaskId("Deploy") });

  expect(getTask(database, { taskId }).subtasks.map((subtask) => subtask.checked)).toEqual([
    false,
    false,
    true,
  ]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("checking a checked subtask records no change", () => {
  checkSubtask(database, { actorId: "agent-00000001", subtaskId: subtaskId("Code") });

  checkSubtask(database, { actorId: "agent-00000002", subtaskId: subtaskId("Code") });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a subtask is unchecked", () => {
  checkSubtask(database, { actorId: "agent-00000001", subtaskId: subtaskId("Code") });

  uncheckSubtask(database, { actorId: "agent-00000002", subtaskId: subtaskId("Code") });

  expect(getTask(database, { taskId }).subtasks[0]).toMatchObject({
    title: "Code",
    checked: false,
  });
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("a subtask is moved and the others keep their order", () => {
  moveSubtask(database, { actorId: "agent-00000002", subtaskId: subtaskId("Deploy"), position: 0 });

  expect(subtaskTitles()).toEqual(["Deploy", "Code", "Review"]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("a subtask is renamed", () => {
  const reviewSubtaskId = subtaskId("Review");

  renameSubtask(database, {
    actorId: "agent-00000002",
    subtaskId: reviewSubtaskId,
    title: "Code review",
  });

  expect(subtaskTitles()).toEqual(["Code", "Code review", "Deploy"]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("a subtask is removed and the positions stay contiguous", () => {
  const codeSubtaskId = subtaskId("Code");

  removeSubtask(database, { actorId: "agent-00000002", subtaskId: codeSubtaskId });

  expect(getTask(database, { taskId }).subtasks).toMatchObject([
    { title: "Review", position: 0 },
    { title: "Deploy", position: 1 },
  ]);
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("a position outside the list is rejected", () => {
  expect(() =>
    addSubtask(database, { actorId: "agent-00000001", taskId, title: "Announce", position: 4 }),
  ).toThrow(SubtaskPositionOutOfRangeError);
  expect(() =>
    moveSubtask(database, { actorId: "agent-00000001", subtaskId: subtaskId("Code"), position: 3 }),
  ).toThrow(SubtaskPositionOutOfRangeError);
});

test("an unknown subtask or task is rejected", () => {
  expect(() => checkSubtask(database, { actorId: "agent-00000001", subtaskId: 99 })).toThrow(
    SubtaskNotFoundError,
  );
  expect(() =>
    addSubtask(database, { actorId: "agent-00000001", taskId: 99, title: "Announce" }),
  ).toThrow(TaskNotFoundError);
});
