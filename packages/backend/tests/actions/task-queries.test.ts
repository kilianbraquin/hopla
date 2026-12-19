import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ZodError } from "zod";
import { createActorId } from "../../src/actions/actors.ts";
import { ProjectNotFoundError, TaskNotFoundError } from "../../src/actions/errors.ts";
import { createProject } from "../../src/actions/projects.ts";
import { findTasks } from "../../src/actions/search-queries.ts";
import { addSubtask, checkSubtask } from "../../src/actions/subtasks.ts";
import { assignTag, createTag } from "../../src/actions/tags.ts";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { createTask, updateTask } from "../../src/actions/tasks.ts";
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
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-01T09:00:00Z"));
  ({ database, billingProjectId, reportTaskId, invoiceTaskId, cleanupTaskId } =
    openDatabaseWithSampleTasks());
});

afterEach(() => {
  vi.useRealTimers();
});

test("tasks are listed from the most recently modified", () => {
  expect(ids(listTasks(database, {}))).toEqual([cleanupTaskId, invoiceTaskId, reportTaskId]);

  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    description: "Half done",
  });

  expect(ids(listTasks(database, {}))).toEqual([reportTaskId, cleanupTaskId, invoiceTaskId]);
});

test("active and archived tasks are listed apart", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "CANCELED" });

  expect(ids(listTasks(database, { archived: false }))).toEqual([invoiceTaskId]);
  expect(ids(listTasks(database, { archived: true }))).toEqual([reportTaskId, cleanupTaskId]);
});

test("tasks are filtered by project", () => {
  expect(ids(listTasks(database, { projectId: billingProjectId }))).toEqual([
    cleanupTaskId,
    invoiceTaskId,
  ]);
  expect(ids(listTasks(database, { projectId: billingProjectId, archived: false }))).toEqual([
    invoiceTaskId,
  ]);
});

test("listing the tasks of a project that does not exist fails", () => {
  expect(() => listTasks(database, { projectId: 42 })).toThrow(ProjectNotFoundError);
});

test("tasks are filtered by the date of their last modification, whatever its time zone", () => {
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    description: "Half done",
  });

  expect(ids(listTasks(database, { updatedSince: "2026-11-03T09:00:00Z" }))).toEqual([
    reportTaskId,
  ]);
  expect(ids(listTasks(database, { updatedSince: "2026-11-03T10:00:00+01:00" }))).toEqual([
    reportTaskId,
  ]);
  expect(listTasks(database, { updatedSince: "2026-11-03T09:00:01Z" })).toEqual([]);
});

test("the last modification filter combines with the other filters", () => {
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "DONE" });
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: invoiceTaskId,
    description: "Half done",
  });

  expect(
    ids(listTasks(database, { updatedSince: "2026-11-02T00:00:00Z", archived: false })),
  ).toEqual([invoiceTaskId]);
});

test("filtering on a date without a time zone fails", () => {
  expect(() => listTasks(database, { updatedSince: "2026-11-03T09:00:00" })).toThrow(ZodError);
  expect(() => listTasks(database, { updatedSince: "2026-11-03" })).toThrow(ZodError);
});

test("a limit keeps the most recently modified tasks", () => {
  expect(ids(listTasks(database, { limit: 2 }))).toEqual([cleanupTaskId, invoiceTaskId]);
  expect(ids(listTasks(database, { archived: false, limit: 1 }))).toEqual([invoiceTaskId]);
  expect(ids(listTasks(database, { limit: 10 }))).toEqual([
    cleanupTaskId,
    invoiceTaskId,
    reportTaskId,
  ]);
  expect(() => listTasks(database, { limit: 0 })).toThrow(ZodError);
});

test("a sorting by status lists the tasks in progress, waiting, to do, done, then canceled", () => {
  const waitingTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Wait for the review",
    status: "WAITING",
  });
  const canceledTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Migrate the archive",
    status: "CANCELED",
  });
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "IN_PROGRESS" });

  expect(ids(listTasks(database, { sorting: "status" }))).toEqual([
    reportTaskId,
    waitingTaskId,
    invoiceTaskId,
    cleanupTaskId,
    canceledTaskId,
  ]);
});

test("a sorting by creation date lists the most recently created tasks first", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  const lastCreatedTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Plan the next quarter",
  });
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    description: "Half done",
  });

  expect(ids(listTasks(database, { sorting: "modificationDate" }))[0]).toBe(reportTaskId);
  expect(ids(listTasks(database, { sorting: "creationDate" }))[0]).toBe(lastCreatedTaskId);
});

test("a sorting by archiving date lists the most recently archived tasks first, then the active tasks", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "CANCELED" });
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: cleanupTaskId,
    description: "Checked twice",
  });

  expect(ids(listTasks(database, { sorting: "modificationDate" }))[0]).toBe(cleanupTaskId);
  expect(ids(listTasks(database, { sorting: "archivingDate" }))).toEqual([
    reportTaskId,
    cleanupTaskId,
    invoiceTaskId,
  ]);
});

test("a task tells when it was created and last changed, itself or one of its parts", () => {
  function readDates(taskId: number) {
    const { createdAt, updatedAt } = getTask(database, { taskId });
    return { createdAt, updatedAt };
  }

  expect(readDates(reportTaskId)).toEqual({
    createdAt: new Date("2026-11-01T09:00:00Z"),
    updatedAt: new Date("2026-11-01T09:00:00Z"),
  });

  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    title: "Write the annual report",
  });

  expect(readDates(reportTaskId)).toEqual({
    createdAt: new Date("2026-11-01T09:00:00Z"),
    updatedAt: new Date("2026-11-02T09:00:00Z"),
  });

  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  addSubtask(database, { actorId: "agent-00000001", taskId: reportTaskId, title: "Draft" });

  expect(readDates(reportTaskId).updatedAt).toEqual(new Date("2026-11-03T09:00:00Z"));

  vi.setSystemTime(new Date("2026-11-04T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    title: "Write the annual report",
  });

  expect(readDates(reportTaskId).updatedAt).toEqual(new Date("2026-11-03T09:00:00Z"));
});

test("a task tells when it last took a final status, at its creation or later, until it is reopened", () => {
  function readArchivedAt(taskId: number) {
    return getTask(database, { taskId }).archivedAt;
  }

  expect(readArchivedAt(cleanupTaskId)).toEqual(new Date("2026-11-01T09:00:00Z"));
  expect(readArchivedAt(reportTaskId)).toBeNull();

  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "DONE" });

  expect(readArchivedAt(reportTaskId)).toEqual(new Date("2026-11-02T09:00:00Z"));

  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "CANCELED" });

  expect(readArchivedAt(reportTaskId)).toEqual(new Date("2026-11-03T09:00:00Z"));

  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "TODO" });

  expect(readArchivedAt(reportTaskId)).toBeNull();

  vi.setSystemTime(new Date("2026-11-04T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "DONE" });

  expect(readArchivedAt(reportTaskId)).toEqual(new Date("2026-11-04T09:00:00Z"));
});

test("a sorting by title is alphabetical, whatever the case and the accents", () => {
  const lowerCaseTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "apply the migration",
  });
  const accentedTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Écrire les tests",
  });
  const lastTaskId = createTask(database, { actorId: "agent-00000001", title: "zip the logs" });

  expect(ids(listTasks(database, { sorting: "title" }))).toEqual([
    lowerCaseTaskId,
    cleanupTaskId,
    accentedTaskId,
    invoiceTaskId,
    reportTaskId,
    lastTaskId,
  ]);
});

test("the tasks a sorting does not tell apart are listed from the most recently modified", () => {
  expect(ids(listTasks(database, { sorting: "status" }))).toEqual([
    invoiceTaskId,
    reportTaskId,
    cleanupTaskId,
  ]);

  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    description: "Half done",
  });

  expect(ids(listTasks(database, { sorting: "status" }))).toEqual([
    reportTaskId,
    invoiceTaskId,
    cleanupTaskId,
  ]);
  expect(ids(listTasks(database, { sorting: "creationDate" }))).toEqual([
    reportTaskId,
    cleanupTaskId,
    invoiceTaskId,
  ]);
});

test("a limit keeps the first tasks of the sorting", () => {
  expect(ids(listTasks(database, { sorting: "title", limit: 2 }))).toEqual([
    cleanupTaskId,
    invoiceTaskId,
  ]);
});

test("listing the tasks with a sorting that does not exist fails", () => {
  // @ts-expect-error a sorting that does not exist
  expect(() => listTasks(database, { sorting: "priority" })).toThrow(ZodError);
});

test("tasks are filtered by one of several statuses", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "WAITING" });

  expect(ids(listTasks(database, { anyOfStatuses: ["DONE", "WAITING"] }))).toEqual([
    reportTaskId,
    cleanupTaskId,
  ]);
  expect(ids(listTasks(database, { anyOfStatuses: ["TODO"] }))).toEqual([invoiceTaskId]);
  expect(listTasks(database, { anyOfStatuses: ["WAITING"], projectId: billingProjectId })).toEqual(
    [],
  );
  expect(() => listTasks(database, { anyOfStatuses: ["BLOCKED" as never] })).toThrow(ZodError);
});

test("tasks are filtered by one of several projects, the tasks without a project among them", () => {
  const supportProjectId = createProject(database, { actorId: "agent-00000001", name: "support" });
  const ticketTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Answer the ticket",
    projectId: supportProjectId,
  });

  expect(ids(listTasks(database, { anyOfProjectIds: [billingProjectId] }))).toEqual([
    cleanupTaskId,
    invoiceTaskId,
  ]);
  expect(ids(listTasks(database, { anyOfProjectIds: [null] }))).toEqual([reportTaskId]);
  expect(ids(listTasks(database, { anyOfProjectIds: [supportProjectId, null] }))).toEqual([
    ticketTaskId,
    reportTaskId,
  ]);
  expect(listTasks(database, { anyOfProjectIds: [42] })).toEqual([]);
});

test("tasks are filtered by one of several tags, the tasks without a tag among them", () => {
  const bugTagId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const urgentTagId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  assignTag(database, { actorId: "agent-00000001", taskId: invoiceTaskId, tagId: bugTagId });
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  assignTag(database, { actorId: "agent-00000001", taskId: reportTaskId, tagId: urgentTagId });

  expect(ids(listTasks(database, { anyOfTagIds: [bugTagId, urgentTagId] }))).toEqual([
    reportTaskId,
    invoiceTaskId,
  ]);
  expect(ids(listTasks(database, { anyOfTagIds: [urgentTagId] }))).toEqual([reportTaskId]);
  expect(ids(listTasks(database, { anyOfTagIds: [null] }))).toEqual([cleanupTaskId]);
  expect(ids(listTasks(database, { anyOfTagIds: [urgentTagId, null] }))).toEqual([
    reportTaskId,
    cleanupTaskId,
  ]);
  expect(listTasks(database, { anyOfTagIds: [42] })).toEqual([]);
});

test("a filter by one of several values combines with the other filters", () => {
  const bugTagId = createTag(database, { actorId: "agent-00000001", name: "bug" });
  const urgentTagId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  assignTag(database, { actorId: "agent-00000001", taskId: invoiceTaskId, tagId: bugTagId });
  assignTag(database, { actorId: "agent-00000001", taskId: cleanupTaskId, tagId: bugTagId });
  assignTag(database, { actorId: "agent-00000001", taskId: cleanupTaskId, tagId: urgentTagId });
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  assignTag(database, { actorId: "agent-00000001", taskId: reportTaskId, tagId: urgentTagId });

  expect(ids(listTasks(database, { tagId: bugTagId, anyOfTagIds: [urgentTagId] }))).toEqual([
    cleanupTaskId,
  ]);
  expect(
    ids(
      listTasks(database, {
        archived: false,
        anyOfProjectIds: [billingProjectId, null],
        anyOfStatuses: ["TODO", "DONE"],
        anyOfTagIds: [bugTagId, urgentTagId],
      }),
    ),
  ).toEqual([reportTaskId, invoiceTaskId]);
});

test("a filter by one of several values keeps every task without a value", () => {
  expect(
    ids(listTasks(database, { anyOfStatuses: [], anyOfProjectIds: [], anyOfTagIds: [] })),
  ).toEqual([cleanupTaskId, invoiceTaskId, reportTaskId]);
});

test("tasks are filtered by the number of a pull request they link to, in any repository and archived or not", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  const releaseTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Release the website",
    status: "DONE",
    links: ["https://github.com/acme/website/pull/12/files"],
  });
  createTask(database, {
    actorId: "agent-00000001",
    title: "Review the other pull request and the issue",
    links: ["https://github.com/acme/app/pull/120", "https://github.com/acme/app/issues/12"],
  });
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  const mobileTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the mobile release",
    links: ["https://github.com/acme/mobile/pull//12"],
  });

  expect(ids(listTasks(database, { pullRequestNumber: 12 }))).toEqual([
    mobileTaskId,
    releaseTaskId,
    invoiceTaskId,
  ]);
  expect(ids(listTasks(database, { pullRequestNumber: 12, archived: false }))).toEqual([
    mobileTaskId,
    invoiceTaskId,
  ]);
  expect(listTasks(database, { pullRequestNumber: 7 })).toEqual([]);
});

test("more tasks than a query of SQLite takes variables are listed with their links, tags and project", () => {
  const urgentTagId = createTag(database, { actorId: "agent-00000001", name: "urgent" });
  insertTasksBeyondSqliteVariableLimit(database, {
    projectId: billingProjectId,
    tagId: urgentTagId,
  });
  const firstRenewalTask = {
    title: "Renew certificate 1",
    links: ["https://certificates.example.com/Renew-certificate-1"],
    project: { id: billingProjectId },
    tags: [{ id: urgentTagId, name: "urgent" }],
  };

  const urgentTasks = listTasks(database, { anyOfTagIds: [urgentTagId] });
  expect(urgentTasks).toHaveLength(TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT);
  expect(urgentTasks.at(-1)).toMatchObject(firstRenewalTask);

  const limitedTasks = listTasks(database, { limit: TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT });
  expect(limitedTasks).toHaveLength(TASK_COUNT_BEYOND_SQLITE_VARIABLE_LIMIT);
  expect(limitedTasks.at(-1)).toMatchObject(firstRenewalTask);
});

test("a listed or found task comes without its description, which reading the task gives", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    description: "Figures of the last quarter",
  });

  const [listedTask] = listTasks(database, { limit: 1 });
  const [foundTask] = findTasks(database, { query: "quarterly" });

  expect(listedTask).toMatchObject({ id: reportTaskId });
  expect(listedTask).not.toHaveProperty("description");
  expect(foundTask).toMatchObject({ id: reportTaskId });
  expect(foundTask).not.toHaveProperty("description");
  expect(getTask(database, { taskId: reportTaskId }).description).toBe(
    "Figures of the last quarter",
  );
});

test("a listed task carries the count of its subtasks and of the checked ones", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the feature",
    subtasks: ["Code", "Review", "Deploy"],
  });
  const subtasksToCheck = getTask(database, { taskId }).subtasks.slice(0, 2);
  for (const subtask of subtasksToCheck) {
    checkSubtask(database, { actorId: "agent-00000001", subtaskId: subtask.id });
  }

  expect(listTasks(database, { archived: false })).toMatchObject([
    { id: taskId, subtaskCount: 3, checkedSubtaskCount: 2 },
    { id: invoiceTaskId, subtaskCount: 0, checkedSubtaskCount: 0 },
    { id: reportTaskId, subtaskCount: 0, checkedSubtaskCount: 0 },
  ]);
});

test("a listed task carries the id and the name of its project", () => {
  expect(listTasks(database, { archived: false })).toEqual([
    expect.objectContaining({
      id: invoiceTaskId,
      project: { id: billingProjectId, name: "billing", color: "teal" },
    }),
    expect.objectContaining({ id: reportTaskId, project: null }),
  ]);
});

test("a task carries the actors that changed it, from the most recently active", () => {
  const sessionActorId = createActorId(database, {
    tool: "claude-code",
    sessionId: "session-1",
  });
  vi.setSystemTime(new Date("2026-11-05T09:00:00Z"));
  checkSubtask(database, {
    actorId: sessionActorId,
    subtaskId: addSubtask(database, {
      actorId: sessionActorId,
      taskId: reportTaskId,
      title: "Draft",
    }),
  });

  expect(getTask(database, { taskId: reportTaskId }).actors).toEqual([
    {
      id: sessionActorId,
      tool: "claude-code",
      sessionId: "session-1",
      hasChangedTask: true,
      lastActivityAt: new Date("2026-11-05T09:00:00Z"),
    },
    {
      id: "agent-00000001",
      tool: "claude-code",
      sessionId: null,
      hasChangedTask: true,
      lastActivityAt: new Date("2026-11-01T09:00:00Z"),
    },
  ]);
});

test("reading a task that does not exist fails", () => {
  expect(() => getTask(database, { taskId: 42 })).toThrow(TaskNotFoundError);
});
