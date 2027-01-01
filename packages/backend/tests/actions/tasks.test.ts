import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ZodError } from "zod";
import {
  ActorNotFoundError,
  ProjectNotFoundError,
  TaskNotFoundError,
  TaskNotWaitingError,
  TaskWaitsForItselfError,
} from "../../src/actions/errors.ts";
import { createProject, listProjects } from "../../src/actions/projects.ts";
import { assignTag, createTag, listTags } from "../../src/actions/tags.ts";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { createTask, deleteTask, updateTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { links, taskActors, tasks, taskTags } from "../../src/database/schema.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
});

afterEach(() => {
  vi.useRealTimers();
});

function createTaskWaitingUntil(date: string): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title: "Draw the Halloween logo",
    status: "WAITING",
    waitingFor: { kind: "date", date },
  });
}

test("a task is created in BACKLOG unless stated otherwise", () => {
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });

  expect(getTask(database, { taskId })).toMatchObject({
    title: "Write the report",
    status: "BACKLOG",
    description: null,
  });
});

test("creating a task records who created it", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    status: "IN_PROGRESS",
  });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a task can be created with links and a project", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    links: ["https://github.com/acme/app/pull/12"],
    projectId,
  });

  const task = getTask(database, { taskId });
  expect(task.links).toEqual(["https://github.com/acme/app/pull/12"]);
  expect(task.project).toEqual({ id: projectId, name: "billing", color: "teal" });
});

test("a task cannot be created with a project that does not exist", () => {
  expect(() =>
    createTask(database, {
      actorId: "agent-00000001",
      title: "Write the report",
      projectId: 42,
    }),
  ).toThrow(ProjectNotFoundError);
  expect(listTasks(database, {})).toEqual([]);
});

test("a change to a field is recorded with the actor id", () => {
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });

  updateTask(database, {
    actorId: "agent-00000002",
    taskId,
    title: "Write the final report",
    description: "Cover the third quarter.",
  });

  expect(getTask(database, { taskId })).toMatchObject({
    title: "Write the final report",
    description: "Cover the third quarter.",
  });
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("a status change is recorded with the actor id", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    status: "NEXT",
  });

  updateTask(database, { actorId: "agent-00000002", taskId, status: "BACKLOG" });

  expect(getTask(database, { taskId })).toMatchObject({ status: "BACKLOG" });
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");
});

test("writing the current values records no change", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    status: "NEXT",
  });

  updateTask(database, {
    actorId: "agent-00000002",
    taskId,
    title: "Write the report",
    status: "NEXT",
    description: null,
  });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test("a field is cleared with null", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    description: "Figures of the last quarter",
  });

  updateTask(database, { actorId: "agent-00000001", taskId, description: null });

  expect(getTask(database, { taskId })).toMatchObject({ description: null });
});

test("an archived task is reopened by leaving its final status", () => {
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });
  updateTask(database, { actorId: "agent-00000001", taskId, status: "DONE" });
  expect(listTasks(database, { archived: false })).toEqual([]);

  updateTask(database, { actorId: "agent-00000001", taskId, status: "IN_PROGRESS" });

  expect(listTasks(database, { archived: false }).map((task) => task.id)).toEqual([taskId]);
  expect(listTasks(database, { archived: true })).toEqual([]);
});

test("a task waits for a date, which is fulfilled from the midnight of the user", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2027, 8, 30, 23, 59, 59));
  const taskId = createTaskWaitingUntil("2027-10-01");

  expect(getTask(database, { taskId }).waitingFor).toEqual({
    kind: "date",
    date: "2027-10-01",
    isFulfilled: false,
  });

  vi.setSystemTime(new Date(2027, 9, 1));

  expect(getTask(database, { taskId }).waitingFor).toMatchObject({ isFulfilled: true });
  expect(listTasks(database, {})).toMatchObject([{ waitingFor: { isFulfilled: true } }]);
});

test("a task can wait for a date that has passed", () => {
  const taskId = createTaskWaitingUntil("2020-01-31");

  expect(getTask(database, { taskId }).waitingFor).toMatchObject({ isFulfilled: true });
});

test("a task in WAITING waits for nothing known unless stated otherwise", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    status: "WAITING",
  });

  expect(getTask(database, { taskId }).waitingFor).toBeNull();
});

test("what a task waits for is changed, kept by the changes of other fields and cleared with null", () => {
  const taskId = createTaskWaitingUntil("2027-10-01");

  updateTask(database, {
    actorId: "agent-00000002",
    taskId,
    waitingFor: { kind: "date", date: "2027-10-15" },
  });
  expect(actorIdsThatChangedTask(database, taskId)).toContain("agent-00000002");

  updateTask(database, { actorId: "agent-00000001", taskId, status: "WAITING", title: "Logo" });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({ date: "2027-10-15" });

  updateTask(database, { actorId: "agent-00000001", taskId, waitingFor: null });
  expect(getTask(database, { taskId })).toMatchObject({ status: "WAITING", waitingFor: null });
});

test("writing the date a task already waits for records no change", () => {
  const taskId = createTaskWaitingUntil("2027-10-01");

  updateTask(database, {
    actorId: "agent-00000002",
    taskId,
    waitingFor: { kind: "date", date: "2027-10-01" },
  });

  expect(actorIdsThatChangedTask(database, taskId)).toEqual(["agent-00000001"]);
});

test.each(["IN_PROGRESS", "DONE"] as const)(
  "a task set to %s no longer waits for its date, even once it waits again",
  (status) => {
    const taskId = createTaskWaitingUntil("2027-10-01");

    updateTask(database, { actorId: "agent-00000001", taskId, status });
    expect(getTask(database, { taskId }).waitingFor).toBeNull();

    updateTask(database, { actorId: "agent-00000001", taskId, status: "WAITING" });
    expect(getTask(database, { taskId }).waitingFor).toBeNull();
  },
);

test("a task in another status than WAITING cannot wait for a date", () => {
  const waitingFor = { kind: "date", date: "2027-10-01" } as const;
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });

  expect(() =>
    createTask(database, { actorId: "agent-00000001", title: "Draw the logo", waitingFor }),
  ).toThrow(TaskNotWaitingError);
  expect(() => updateTask(database, { actorId: "agent-00000001", taskId, waitingFor })).toThrow(
    TaskNotWaitingError,
  );
  expect(listTasks(database, {})).toMatchObject([{ id: taskId, waitingFor: null }]);

  updateTask(database, { actorId: "agent-00000001", taskId, status: "WAITING", waitingFor });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject(waitingFor);
});

function createTaskWaitingForTasks(taskIds: number[]): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title: "Publish the site",
    status: "WAITING",
    waitingFor: { kind: "tasks", taskIds },
  });
}

function createAwaitedTask(title: string): number {
  return createTask(database, { actorId: "agent-00000001", title });
}

test("a task waits for other tasks, which is fulfilled once they are all done or canceled", () => {
  const domainTaskId = createAwaitedTask("Reserve the domain");
  const pagesTaskId = createAwaitedTask("Translate the pages");
  const taskId = createTaskWaitingForTasks([pagesTaskId, domainTaskId]);

  expect(getTask(database, { taskId }).waitingFor).toEqual({
    kind: "tasks",
    tasks: [
      { id: pagesTaskId, title: "Translate the pages", status: "BACKLOG" },
      { id: domainTaskId, title: "Reserve the domain", status: "BACKLOG" },
    ],
    isFulfilled: false,
  });

  updateTask(database, { actorId: "agent-00000001", taskId: pagesTaskId, status: "DONE" });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({ isFulfilled: false });

  updateTask(database, { actorId: "agent-00000001", taskId: domainTaskId, status: "CANCELED" });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    tasks: [{ status: "DONE" }, { status: "CANCELED" }],
    isFulfilled: true,
  });
});

test("a deleted task is no longer waited for, and the last one leaves the task ready to resume", () => {
  const domainTaskId = createAwaitedTask("Reserve the domain");
  const pagesTaskId = createAwaitedTask("Translate the pages");
  const taskId = createTaskWaitingForTasks([domainTaskId, pagesTaskId]);

  deleteTask(database, { actorId: "agent-00000001", taskId: domainTaskId });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    tasks: [{ id: pagesTaskId }],
    isFulfilled: false,
  });

  deleteTask(database, { actorId: "agent-00000001", taskId: pagesTaskId });
  expect(getTask(database, { taskId }).waitingFor).toEqual({
    kind: "tasks",
    tasks: [],
    isFulfilled: true,
  });
});

test("a task waits once for a task given twice", () => {
  const domainTaskId = createAwaitedTask("Reserve the domain");
  const taskId = createTaskWaitingForTasks([domainTaskId, domainTaskId]);

  expect(getTask(database, { taskId }).waitingFor).toMatchObject({ tasks: [{ id: domainTaskId }] });
});

test("a task cannot wait for a task that does not exist", () => {
  expect(() => createTaskWaitingForTasks([99])).toThrow(TaskNotFoundError);

  expect(listTasks(database, {})).toEqual([]);
});

test("a task cannot wait for itself, directly or through other tasks", () => {
  const taskId = createAwaitedTask("Reserve the domain");
  const waitingTaskId = createTaskWaitingForTasks([taskId]);
  const lastTaskId = createTaskWaitingForTasks([waitingTaskId]);

  for (const awaitedTaskId of [taskId, waitingTaskId, lastTaskId]) {
    expect(() =>
      updateTask(database, {
        actorId: "agent-00000001",
        taskId,
        status: "WAITING",
        waitingFor: { kind: "tasks", taskIds: [awaitedTaskId] },
      }),
    ).toThrow(TaskWaitsForItselfError);
  }
  expect(getTask(database, { taskId })).toMatchObject({ status: "BACKLOG", waitingFor: null });
});

test("updating a task that does not exist fails", () => {
  expect(() =>
    updateTask(database, { actorId: "agent-00000001", taskId: 42, title: "Nope" }),
  ).toThrow(TaskNotFoundError);
});

test("a deleted task is gone with its links, its tags and its actors", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const tagId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    links: ["https://github.com/acme/app/pull/12"],
    projectId,
    tagIds: [tagId],
  });

  deleteTask(database, { actorId: "agent-00000002", taskId });

  expect(() => getTask(database, { taskId })).toThrow(TaskNotFoundError);
  expect(listTasks(database, {})).toEqual([]);
  expect(database.select().from(links).all()).toEqual([]);
  expect(database.select().from(taskTags).all()).toEqual([]);
  expect(database.select().from(taskActors).all()).toEqual([]);
  expect(listProjects(database).map((project) => project.id)).toEqual([projectId]);
  expect(listTags(database).map((tag) => tag.id)).toEqual([tagId]);
});

test("deleting a task leaves the other tasks as they are", () => {
  const tagId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  const reportTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the report",
    tagIds: [tagId],
  });
  const slidesTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Prepare the slides",
    links: ["https://github.com/acme/app/pull/12"],
  });
  assignTag(database, { actorId: "agent-00000001", taskId: slidesTaskId, tagId });
  const slidesTask = getTask(database, { taskId: slidesTaskId });

  deleteTask(database, { actorId: "agent-00000001", taskId: reportTaskId });

  expect(getTask(database, { taskId: slidesTaskId })).toEqual(slidesTask);
});

test("deleting a parent task keeps its subtasks, without a parent task", () => {
  const releaseTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Publish the release",
  });
  const changelogTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Write the changelog",
    parentTaskId: releaseTaskId,
  });

  deleteTask(database, { actorId: "agent-00000001", taskId: releaseTaskId });

  expect(
    database.select({ id: tasks.id, parentTaskId: tasks.parentTaskId }).from(tasks).all(),
  ).toEqual([{ id: changelogTaskId, parentTaskId: null }]);
});

test("the id of a deleted task is not given to a new task", () => {
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });
  deleteTask(database, { actorId: "agent-00000001", taskId });

  const newTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Prepare the slides",
  });

  expect(newTaskId).toBeGreaterThan(taskId);
});

test("deleting a task that does not exist fails", () => {
  expect(() => deleteTask(database, { actorId: "agent-00000001", taskId: 42 })).toThrow(
    TaskNotFoundError,
  );
});

test("an unknown actor cannot delete a task", () => {
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });

  expect(() => deleteTask(database, { actorId: "agent-99999999", taskId })).toThrow(
    ActorNotFoundError,
  );
  expect(getTask(database, { taskId })).toMatchObject({ title: "Write the report" });
});

test("invalid input is rejected", () => {
  expect(() => createTask(database, { actorId: "agent-00000001", title: "  " })).toThrow(ZodError);
});

test("an empty description is rejected, a description being cleared with null", () => {
  const taskId = createTask(database, { actorId: "agent-00000001", title: "Write the report" });

  expect(() =>
    createTask(database, { actorId: "agent-00000001", title: "Send the invoice", description: "" }),
  ).toThrow(ZodError);
  expect(() =>
    updateTask(database, { actorId: "agent-00000001", taskId, description: "  " }),
  ).toThrow(ZodError);
});
