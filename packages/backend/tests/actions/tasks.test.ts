import { eq } from "drizzle-orm";
import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import {
  ActorNotFoundError,
  ProjectNotFoundError,
  TaskNotFoundError,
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
  });
  database
    .update(tasks)
    .set({ parentTaskId: releaseTaskId })
    .where(eq(tasks.id, changelogTaskId))
    .run();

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
