import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  ActorNotFoundError,
  ParentTaskIsSubtaskError,
  SubtaskProjectError,
  TaskHasSubtasksError,
  TaskIsItsOwnParentError,
  TaskNotFoundError,
} from "../../src/actions/errors.ts";
import { addLink } from "../../src/actions/links.ts";
import { assignParentTask, unassignParentTask } from "../../src/actions/parent-tasks.ts";
import { assignProject, createProject, unassignProject } from "../../src/actions/projects.ts";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { createTask, updateTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { tasks } from "../../src/database/schema.ts";
import { openTestDatabase } from "../test-database.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";

const ACTOR_ID = "agent-00000001";
const OTHER_ACTOR_ID = "agent-00000002";
const CREATION_DATE = new Date("2026-11-01T09:00:00Z");
const CHANGE_DATE = new Date("2026-11-02T09:00:00Z");

let database: Database;
let websiteProjectId: number;
let billingProjectId: number;
let releaseTaskId: number;
let changelogTaskId: number;

function readTask(taskId: number) {
  return database
    .select({
      parentTaskId: tasks.parentTaskId,
      projectId: tasks.projectId,
      updatedAt: tasks.updatedAt,
    })
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .get();
}

function createTaskWithTitle(title: string): number {
  return createTask(database, { actorId: ACTOR_ID, title });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(CREATION_DATE);
  database = openTestDatabase();
  websiteProjectId = createProject(database, { actorId: ACTOR_ID, name: "website" });
  billingProjectId = createProject(database, { actorId: ACTOR_ID, name: "billing" });
  releaseTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Publish the release",
    projectId: websiteProjectId,
  });
  changelogTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Write the changelog",
    parentTaskId: releaseTaskId,
  });
  vi.setSystemTime(CHANGE_DATE);
});

afterEach(() => {
  vi.useRealTimers();
});

test("a task assigned a parent task moves to its project and records the change", () => {
  const announcementTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Write the announcement",
    projectId: billingProjectId,
  });

  assignParentTask(database, {
    actorId: OTHER_ACTOR_ID,
    taskId: announcementTaskId,
    parentTaskId: releaseTaskId,
  });

  expect(readTask(announcementTaskId)).toMatchObject({
    parentTaskId: releaseTaskId,
    projectId: websiteProjectId,
  });
  expect(actorIdsThatChangedTask(database, announcementTaskId)).toContain(OTHER_ACTOR_ID);
});

test("a task assigned a parent task without a project leaves its own", () => {
  const cleanupTaskId = createTaskWithTitle("Clean up the repository");
  const invoiceTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Clean up old invoices",
    projectId: billingProjectId,
  });

  assignParentTask(database, {
    actorId: ACTOR_ID,
    taskId: invoiceTaskId,
    parentTaskId: cleanupTaskId,
  });

  expect(readTask(invoiceTaskId)).toMatchObject({ parentTaskId: cleanupTaskId, projectId: null });
});

test("a subtask assigned another parent task moves to the project of the new one", () => {
  const invoicingTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Rework the invoicing",
    projectId: billingProjectId,
  });

  assignParentTask(database, {
    actorId: ACTOR_ID,
    taskId: changelogTaskId,
    parentTaskId: invoicingTaskId,
  });

  expect(readTask(changelogTaskId)).toMatchObject({
    parentTaskId: invoicingTaskId,
    projectId: billingProjectId,
  });
});

test("assigning the parent task a task already has records no change", () => {
  assignParentTask(database, {
    actorId: OTHER_ACTOR_ID,
    taskId: changelogTaskId,
    parentTaskId: releaseTaskId,
  });

  expect(readTask(changelogTaskId)?.updatedAt).toEqual(CREATION_DATE);
  expect(actorIdsThatChangedTask(database, changelogTaskId)).toEqual([ACTOR_ID]);
});

test("a task cannot be its own parent task", () => {
  expect(() =>
    assignParentTask(database, {
      actorId: ACTOR_ID,
      taskId: releaseTaskId,
      parentTaskId: releaseTaskId,
    }),
  ).toThrow(TaskIsItsOwnParentError);
});

test("a subtask cannot have subtasks", () => {
  const announcementTaskId = createTaskWithTitle("Write the announcement");

  expect(() =>
    assignParentTask(database, {
      actorId: ACTOR_ID,
      taskId: announcementTaskId,
      parentTaskId: changelogTaskId,
    }),
  ).toThrow(ParentTaskIsSubtaskError);
  expect(readTask(announcementTaskId)?.parentTaskId).toBeNull();
});

test("a task that has subtasks cannot have a parent task", () => {
  const roadmapTaskId = createTaskWithTitle("Follow the roadmap");

  expect(() =>
    assignParentTask(database, {
      actorId: ACTOR_ID,
      taskId: releaseTaskId,
      parentTaskId: roadmapTaskId,
    }),
  ).toThrow(TaskHasSubtasksError);
  expect(readTask(releaseTaskId)?.parentTaskId).toBeNull();
});

test("a parent task and its subtask must exist", () => {
  expect(() =>
    assignParentTask(database, { actorId: ACTOR_ID, taskId: 42, parentTaskId: releaseTaskId }),
  ).toThrow(TaskNotFoundError);
  expect(() =>
    assignParentTask(database, { actorId: ACTOR_ID, taskId: changelogTaskId, parentTaskId: 42 }),
  ).toThrow(TaskNotFoundError);
  expect(() => unassignParentTask(database, { actorId: ACTOR_ID, taskId: 42 })).toThrow(
    TaskNotFoundError,
  );
});

test("an unknown actor can neither assign nor unassign a parent task", () => {
  const announcementTaskId = createTaskWithTitle("Write the announcement");

  expect(() =>
    assignParentTask(database, {
      actorId: "agent-99999999",
      taskId: announcementTaskId,
      parentTaskId: releaseTaskId,
    }),
  ).toThrow(ActorNotFoundError);
  expect(() =>
    unassignParentTask(database, { actorId: "agent-99999999", taskId: changelogTaskId }),
  ).toThrow(ActorNotFoundError);
});

test("a subtask taken out of its parent task keeps its project and records the change", () => {
  unassignParentTask(database, { actorId: OTHER_ACTOR_ID, taskId: changelogTaskId });

  expect(readTask(changelogTaskId)).toEqual({
    parentTaskId: null,
    projectId: websiteProjectId,
    updatedAt: CHANGE_DATE,
  });
  expect(actorIdsThatChangedTask(database, changelogTaskId)).toContain(OTHER_ACTOR_ID);
});

test("unassigning the parent task of a task that has none records no change", () => {
  unassignParentTask(database, { actorId: OTHER_ACTOR_ID, taskId: releaseTaskId });

  expect(readTask(releaseTaskId)?.updatedAt).toEqual(CREATION_DATE);
  expect(actorIdsThatChangedTask(database, releaseTaskId)).toEqual([ACTOR_ID]);
});

test("a task created with a parent task takes its project, whatever the project given", () => {
  const cleanupTaskId = createTaskWithTitle("Clean up the repository");

  const announcementTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Write the announcement",
    projectId: billingProjectId,
    parentTaskId: releaseTaskId,
  });
  const branchTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Delete the merged branches",
    projectId: billingProjectId,
    parentTaskId: cleanupTaskId,
  });

  expect(readTask(announcementTaskId)?.projectId).toBe(websiteProjectId);
  expect(readTask(branchTaskId)?.projectId).toBeNull();
});

test("a task refused by its parent task is not created", () => {
  expect(() =>
    createTask(database, {
      actorId: ACTOR_ID,
      title: "List the fixes",
      parentTaskId: changelogTaskId,
    }),
  ).toThrow(ParentTaskIsSubtaskError);
  expect(() =>
    createTask(database, { actorId: ACTOR_ID, title: "List the fixes", parentTaskId: 42 }),
  ).toThrow(TaskNotFoundError);

  expect(listTasks(database, {}).map((task) => task.id)).toEqual([changelogTaskId, releaseTaskId]);
});

test("changing the project of a parent task moves all its subtasks, archived ones included", () => {
  const screenshotTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Take the screenshots",
    status: "DONE",
    parentTaskId: releaseTaskId,
  });
  const otherTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Fix the menu",
    projectId: websiteProjectId,
  });

  assignProject(database, {
    actorId: OTHER_ACTOR_ID,
    taskId: releaseTaskId,
    projectId: billingProjectId,
  });

  for (const taskId of [releaseTaskId, changelogTaskId, screenshotTaskId]) {
    expect(readTask(taskId)?.projectId).toBe(billingProjectId);
    expect(actorIdsThatChangedTask(database, taskId)).toContain(OTHER_ACTOR_ID);
  }
  expect(readTask(otherTaskId)?.projectId).toBe(websiteProjectId);
});

test("taking a parent task out of its project takes its subtasks out of it", () => {
  unassignProject(database, { actorId: ACTOR_ID, taskId: releaseTaskId });

  expect(readTask(changelogTaskId)).toMatchObject({
    parentTaskId: releaseTaskId,
    projectId: null,
  });
});

test("a subtask cannot change project until it is taken out of its parent task", () => {
  expect(() =>
    assignProject(database, {
      actorId: ACTOR_ID,
      taskId: changelogTaskId,
      projectId: billingProjectId,
    }),
  ).toThrow(SubtaskProjectError);
  expect(() => unassignProject(database, { actorId: ACTOR_ID, taskId: changelogTaskId })).toThrow(
    SubtaskProjectError,
  );
  expect(readTask(changelogTaskId)?.projectId).toBe(websiteProjectId);

  unassignParentTask(database, { actorId: ACTOR_ID, taskId: changelogTaskId });
  assignProject(database, {
    actorId: ACTOR_ID,
    taskId: changelogTaskId,
    projectId: billingProjectId,
  });

  expect(readTask(changelogTaskId)?.projectId).toBe(billingProjectId);
});

test("assigning a subtask the project it already has does not fail", () => {
  assignProject(database, {
    actorId: OTHER_ACTOR_ID,
    taskId: changelogTaskId,
    projectId: websiteProjectId,
  });

  expect(actorIdsThatChangedTask(database, changelogTaskId)).toEqual([ACTOR_ID]);
});

test.each([
  {
    change: "a new status",
    changeSubtask: () =>
      updateTask(database, { actorId: OTHER_ACTOR_ID, taskId: changelogTaskId, status: "DONE" }),
  },
  {
    change: "a new link",
    changeSubtask: () =>
      addLink(database, {
        actorId: OTHER_ACTOR_ID,
        taskId: changelogTaskId,
        url: "https://github.com/acme/app/pull/12",
      }),
  },
  {
    change: "its creation",
    changeSubtask: () =>
      createTask(database, {
        actorId: OTHER_ACTOR_ID,
        title: "Write the announcement",
        parentTaskId: releaseTaskId,
      }),
  },
])(
  "$change of a subtask moves the modification date of its parent task alone, without its actor",
  ({ changeSubtask }) => {
    const siblingTaskId = createTask(database, {
      actorId: ACTOR_ID,
      title: "Take the screenshots",
      parentTaskId: releaseTaskId,
    });
    vi.setSystemTime("2026-11-03T09:00:00Z");

    changeSubtask();

    expect(readTask(releaseTaskId)?.updatedAt).toEqual(new Date("2026-11-03T09:00:00Z"));
    expect(readTask(siblingTaskId)?.updatedAt).toEqual(CHANGE_DATE);
    expect(actorIdsThatChangedTask(database, releaseTaskId)).toEqual([ACTOR_ID]);
  },
);

test("a change to a parent task leaves the modification date of its subtasks", () => {
  updateTask(database, { actorId: ACTOR_ID, taskId: releaseTaskId, status: "DONE" });

  expect(getTask(database, { taskId: releaseTaskId }).updatedAt).toEqual(CHANGE_DATE);
  expect(readTask(changelogTaskId)).toMatchObject({
    parentTaskId: releaseTaskId,
    updatedAt: CREATION_DATE,
  });
});
