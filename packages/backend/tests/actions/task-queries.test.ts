import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ZodError } from "zod";
import { createActorId } from "../../src/actions/actors.ts";
import { ProjectNotFoundError, TaskNotFoundError } from "../../src/actions/errors.ts";
import { createProject } from "../../src/actions/projects.ts";
import { findTasks } from "../../src/actions/search-queries.ts";
import { type Settings, updateSettings } from "../../src/actions/settings.ts";
import { addLink } from "../../src/actions/links.ts";
import { assignTag, createTag } from "../../src/actions/tags.ts";
import { getTask, listTaskDescriptions, listTasks } from "../../src/actions/task-queries.ts";
import { createTask, updateTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { ACTIVE_TASK_STATUSES, TASK_STATUSES, type TaskStatus } from "../../src/database/schema.ts";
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

function createSubtask(title: string, status: TaskStatus): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title,
    status,
    parentTaskId: invoiceTaskId,
  });
}

function taskIdsListedWithBacklogHidden(): number[] {
  return ids(
    listTasks(database, {
      anyOfStatuses: ACTIVE_TASK_STATUSES.filter((status) => status !== "BACKLOG"),
      sorting: "status",
      groupedByParentTask: true,
    }),
  );
}

function createSubtaskInEachStatus(): void {
  for (const status of TASK_STATUSES) {
    createSubtask(`Subtask in ${status}`, status);
  }
}

function statusesOfListedSubtasks(): TaskStatus[] {
  return listTasks(database, { groupedByParentTask: true })
    .filter((task) => task.parentTask !== null)
    .map((task) => task.status);
}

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

test("a task of the backlog is listed among the active tasks", () => {
  const backlogTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Translate the invoices",
    status: "BACKLOG",
  });

  expect(ids(listTasks(database, { archived: false }))).toContain(backlogTaskId);
  expect(ids(listTasks(database, { archived: true }))).not.toContain(backlogTaskId);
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

test("a sorting by status lists the tasks in progress, waiting, next, of the backlog, done, then canceled", () => {
  const backlogTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Translate the invoices",
    status: "BACKLOG",
  });
  const canceledTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Migrate the archive",
    status: "CANCELED",
  });
  const waitingTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Renew the contract",
    status: "WAITING",
  });
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "IN_PROGRESS" });

  expect(ids(listTasks(database, { sorting: "status" }))).toEqual([
    reportTaskId,
    waitingTaskId,
    invoiceTaskId,
    backlogTaskId,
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
  addLink(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    url: "https://github.com/acme/app/pull/12",
  });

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

  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "NEXT" });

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

test("tasks are filtered by their ids, archived or not", () => {
  expect(ids(listTasks(database, { anyOfTaskIds: [reportTaskId, cleanupTaskId] }))).toEqual([
    cleanupTaskId,
    reportTaskId,
  ]);
  expect(
    ids(listTasks(database, { anyOfTaskIds: [reportTaskId, cleanupTaskId], archived: false })),
  ).toEqual([reportTaskId]);
});

test("listing tasks by their ids fails when one of them does not exist", () => {
  expect(() => listTasks(database, { anyOfTaskIds: [reportTaskId, 42] })).toThrow(
    new TaskNotFoundError(42),
  );
});

test("tasks are filtered by one of several statuses", () => {
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "BACKLOG" });

  expect(ids(listTasks(database, { anyOfStatuses: ["DONE", "BACKLOG"] }))).toEqual([
    reportTaskId,
    cleanupTaskId,
  ]);
  expect(ids(listTasks(database, { anyOfStatuses: ["NEXT"] }))).toEqual([invoiceTaskId]);
  expect(listTasks(database, { anyOfStatuses: ["BACKLOG"], projectId: billingProjectId })).toEqual(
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
        anyOfStatuses: ["NEXT", "DONE"],
        anyOfTagIds: [bugTagId, urgentTagId],
      }),
    ),
  ).toEqual([reportTaskId, invoiceTaskId]);
});

test("a filter by one of several values keeps every task without a value", () => {
  expect(
    ids(
      listTasks(database, {
        anyOfTaskIds: [],
        anyOfStatuses: [],
        anyOfProjectIds: [],
        anyOfTagIds: [],
      }),
    ),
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

test("a query keeps the tasks that have each of its words in their title or in one of their links", () => {
  expect(ids(listTasks(database, { query: "invoice" }))).toEqual([cleanupTaskId, invoiceTaskId]);
  expect(ids(listTasks(database, { query: "export  invoice" }))).toEqual([invoiceTaskId]);
  expect(ids(listTasks(database, { query: "report proj-7" }))).toEqual([reportTaskId]);
  expect(listTasks(database, { query: "report invoice" })).toEqual([]);
});

test("a query matches a part of a word, in a title and in a link", () => {
  expect(ids(listTasks(database, { query: "quart" }))).toEqual([reportTaskId]);
  expect(ids(listTasks(database, { query: "acme/app/pull/1" }))).toEqual([invoiceTaskId]);
});

test("a query matches a title whatever the case and the accents of either", () => {
  const pinningTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Épingler la tâche",
  });

  expect(ids(listTasks(database, { query: "epingler TACHE" }))).toEqual([pinningTaskId]);
  expect(ids(listTasks(database, { query: "éxport" }))).toEqual([invoiceTaskId]);
});

test("a query matches the encoded characters of a link, typed as they are shown or copied from its URL", () => {
  const demoTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Prepare the demo",
    links: ["https://acme.atlassian.net/wiki/spaces/APP/pages/12/R%C3%A9union+produit"],
  });

  expect(ids(listTasks(database, { query: "réunion" }))).toEqual([demoTaskId]);
  expect(ids(listTasks(database, { query: "REUNION produit" }))).toEqual([demoTaskId]);
  expect(ids(listTasks(database, { query: "R%C3%A9union+produit" }))).toEqual([demoTaskId]);
});

test("a query matches a link that holds a character encoded otherwise than in UTF-8, or a lone %", () => {
  const discountTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Announce the discount",
    links: ["https://acme.example.com/caf%E9/100%/r%C3%A9duction"],
  });

  expect(ids(listTasks(database, { query: "réduction" }))).toEqual([discountTaskId]);
  expect(ids(listTasks(database, { query: "caf%E9/100%" }))).toEqual([discountTaskId]);
});

test("the characters of a query are matched as they are", () => {
  expect(listTasks(database, { query: "100%" })).toEqual([]);
  expect(listTasks(database, { query: "pull_12" })).toEqual([]);
});

test("a query combines with the other filters, the sorting and the limit", () => {
  expect(ids(listTasks(database, { query: "invoice", archived: true }))).toEqual([cleanupTaskId]);
  expect(ids(listTasks(database, { query: "invoice", anyOfStatuses: ["NEXT"] }))).toEqual([
    invoiceTaskId,
  ]);
  expect(ids(listTasks(database, { query: "i", sorting: "title", limit: 2 }))).toEqual([
    cleanupTaskId,
    invoiceTaskId,
  ]);
});

test("listing the tasks with a blank query fails", () => {
  expect(() => listTasks(database, { query: "  " })).toThrow(ZodError);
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

test("the descriptions of several tasks are read together, a task without one included", () => {
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    description: "Figures of the last quarter",
  });
  updateTask(database, { actorId: "agent-00000001", taskId: invoiceTaskId, description: null });

  const taskDescriptions = listTaskDescriptions(database, {
    taskIds: [reportTaskId, invoiceTaskId],
  });

  expect(new Map(taskDescriptions.map((task) => [task.taskId, task.description]))).toEqual(
    new Map([
      [reportTaskId, "Figures of the last quarter"],
      [invoiceTaskId, null],
    ]),
  );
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
    sessionId: "060e33c3-bb78-44b0-8adb-45f7aaaa7cca",
  });
  vi.setSystemTime(new Date("2026-11-05T09:00:00Z"));
  addLink(database, {
    actorId: sessionActorId,
    taskId: reportTaskId,
    url: "https://github.com/acme/app/pull/12",
  });

  expect(getTask(database, { taskId: reportTaskId }).actors).toEqual([
    {
      id: sessionActorId,
      tool: "claude-code",
      sessionId: "060e33c3-bb78-44b0-8adb-45f7aaaa7cca",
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

test("a subtask tells its parent task, and a parent task the progress of its subtasks without the canceled ones", () => {
  createSubtask("Test the export", "DONE");
  createSubtask("Document the export", "CANCELED");
  const translationTaskId = createSubtask("Translate the export", "BACKLOG");

  const parentTask = getTask(database, { taskId: invoiceTaskId });
  const subtask = getTask(database, { taskId: translationTaskId });

  expect(parentTask.parentTask).toBeNull();
  expect(parentTask.subtaskProgress).toEqual({ done: 1, total: 2 });
  expect(subtask.parentTask).toEqual({
    id: invoiceTaskId,
    title: "Fix the invoice export",
    status: "NEXT",
  });
  expect(subtask.subtaskProgress).toBeNull();
});

test("a parent task whose subtasks are all canceled still has a progress, of zero", () => {
  createSubtask("Document the export", "CANCELED");

  expect(getTask(database, { taskId: invoiceTaskId }).subtaskProgress).toEqual({
    done: 0,
    total: 0,
  });
});

test("reading a parent task gives its subtasks by status, archived ones included", () => {
  const canceledTaskId = createSubtask("Document the export", "CANCELED");
  const doneTaskId = createSubtask("Test the export", "DONE");
  const backlogTaskId = createSubtask("Translate the export", "BACKLOG");
  const nextTaskId = createSubtask("Announce the export", "NEXT");
  const startedTaskId = createSubtask("Fix the rounding", "IN_PROGRESS");

  expect(ids(getTask(database, { taskId: invoiceTaskId }).subtasks)).toEqual([
    startedTaskId,
    nextTaskId,
    backlogTaskId,
    doneTaskId,
    canceledTaskId,
  ]);
  expect(getTask(database, { taskId: reportTaskId }).subtasks).toEqual([]);
});

test("reading a task gives the summaries of the tasks it waits for by status, archived ones included", () => {
  const startedTaskId = createSubtask("Fix the rounding", "IN_PROGRESS");
  const doneTaskId = createSubtask("Test the export", "DONE");
  const waitingTaskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Send the invoices",
    status: "WAITING",
    waitingFor: { kind: "tasks", taskIds: [doneTaskId, startedTaskId] },
  });

  const { awaitedTaskSummaries } = getTask(database, { taskId: waitingTaskId });

  expect(awaitedTaskSummaries).toEqual(
    listTasks(database, { anyOfTaskIds: [startedTaskId, doneTaskId], sorting: "status" }),
  );
  expect(ids(awaitedTaskSummaries)).toEqual([startedTaskId, doneTaskId]);
  expect(getTask(database, { taskId: startedTaskId }).awaitedTaskSummaries).toEqual([]);
});

test("tasks are filtered by whether they have subtasks", () => {
  const subtaskId = createSubtask("Test the export", "DONE");

  expect(ids(listTasks(database, { hasSubtasks: true }))).toEqual([invoiceTaskId]);
  expect(ids(listTasks(database, { hasSubtasks: false })).toSorted()).toEqual(
    [reportTaskId, cleanupTaskId, subtaskId].toSorted(),
  );
});

test("a subtask is listed on its own unless the tasks are grouped by parent task", () => {
  const subtaskId = createSubtask("Test the export", "DONE");

  expect(ids(listTasks(database, {}))).toContain(subtaskId);
  expect(ids(listTasks(database, { groupedByParentTask: false }))).toContain(subtaskId);
  expect(ids(listTasks(database, { groupedByParentTask: true })).toSorted()).toEqual(
    [reportTaskId, invoiceTaskId, cleanupTaskId].toSorted(),
  );
});

test.each<{ parentStatus: TaskStatus; listedStatuses: TaskStatus[] }>([
  { parentStatus: "IN_PROGRESS", listedStatuses: [...ACTIVE_TASK_STATUSES] },
  { parentStatus: "WAITING", listedStatuses: [...ACTIVE_TASK_STATUSES] },
  { parentStatus: "NEXT", listedStatuses: [...ACTIVE_TASK_STATUSES] },
  { parentStatus: "BACKLOG", listedStatuses: [...ACTIVE_TASK_STATUSES] },
  { parentStatus: "DONE", listedStatuses: [...TASK_STATUSES] },
  { parentStatus: "CANCELED", listedStatuses: [...TASK_STATUSES] },
])(
  "grouped by parent task, the subtasks of a parent task in $parentStatus are listed in $listedStatuses",
  ({ parentStatus, listedStatuses }) => {
    createSubtaskInEachStatus();
    updateTask(database, {
      actorId: "agent-00000001",
      taskId: invoiceTaskId,
      status: parentStatus,
    });

    expect(statusesOfListedSubtasks().toSorted()).toEqual(listedStatuses.toSorted());
  },
);

test("grouped by parent task, the active subtasks come right after their parent task, in the sorting of the list", () => {
  const backlogSubtaskId = createSubtask("Translate the export", "BACKLOG");
  const nextSubtaskId = createSubtask("Announce the export", "NEXT");
  const startedSubtaskId = createSubtask("Test the export", "IN_PROGRESS");
  updateTask(database, {
    actorId: "agent-00000001",
    taskId: reportTaskId,
    status: "IN_PROGRESS",
  });

  expect(
    ids(listTasks(database, { archived: false, sorting: "status", groupedByParentTask: true })),
  ).toEqual([reportTaskId, invoiceTaskId, startedSubtaskId, nextSubtaskId, backlogSubtaskId]);
  expect(
    ids(listTasks(database, { archived: false, sorting: "title", groupedByParentTask: true })),
  ).toEqual([invoiceTaskId, nextSubtaskId, startedSubtaskId, backlogSubtaskId, reportTaskId]);
});

test("grouped by parent task, a parent task of the backlog is listed without the backlog only with a subtask outside of it", () => {
  const subtaskId = createSubtask("Test the export", "NEXT");
  updateTask(database, { actorId: "agent-00000001", taskId: invoiceTaskId, status: "BACKLOG" });

  expect(taskIdsListedWithBacklogHidden()).toEqual([reportTaskId, invoiceTaskId, subtaskId]);

  updateTask(database, { actorId: "agent-00000001", taskId: subtaskId, status: "BACKLOG" });

  expect(taskIdsListedWithBacklogHidden()).toEqual([reportTaskId]);
});

test.each<{ listedSubtaskStatuses: Settings["listedSubtaskStatuses"] }>([
  { listedSubtaskStatuses: [] },
  { listedSubtaskStatuses: ["IN_PROGRESS"] },
  { listedSubtaskStatuses: [...ACTIVE_TASK_STATUSES] },
])(
  "grouped by parent task, the subtasks are listed in the statuses of the setting: $listedSubtaskStatuses",
  ({ listedSubtaskStatuses }) => {
    updateSettings(database, { listedSubtaskStatuses });
    createSubtaskInEachStatus();

    expect(statusesOfListedSubtasks().toSorted()).toEqual(listedSubtaskStatuses.toSorted());
  },
);

test("grouped by parent task, the subtasks of the backlog are left out with the backlog, whatever the setting", () => {
  updateSettings(database, { listedSubtaskStatuses: [...ACTIVE_TASK_STATUSES] });
  createSubtask("Translate the export", "BACKLOG");

  expect(taskIdsListedWithBacklogHidden()).toEqual([invoiceTaskId, reportTaskId]);
});

test("grouped by parent task, a parent task of the backlog is listed without the backlog for a subtask in progress that the setting leaves out", () => {
  updateSettings(database, { listedSubtaskStatuses: [] });
  createSubtask("Test the export", "IN_PROGRESS");
  updateTask(database, { actorId: "agent-00000001", taskId: invoiceTaskId, status: "BACKLOG" });

  expect(taskIdsListedWithBacklogHidden()).toEqual([reportTaskId, invoiceTaskId]);
});

test("grouped by parent task, a parent task is listed for a subtask that matches the filters, even when the setting leaves it out", () => {
  updateSettings(database, { listedSubtaskStatuses: [] });
  createSubtask("Translate the export", "BACKLOG");

  expect(
    ids(listTasks(database, { anyOfStatuses: ["BACKLOG"], groupedByParentTask: true })),
  ).toEqual([invoiceTaskId]);
});

test("grouped by parent task, the limit counts the subtasks", () => {
  const subtaskId = createSubtask("Test the export", "NEXT");

  expect(
    ids(listTasks(database, { sorting: "title", groupedByParentTask: true, limit: 3 })),
  ).toEqual([cleanupTaskId, invoiceTaskId, subtaskId]);
});

test("grouped by parent task, a parent task is sorted by the latest modification of its subtasks, and keeps its own date", () => {
  const subtaskId = createSubtask("Test the export", "NEXT");
  vi.setSystemTime(new Date("2026-11-02T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "IN_PROGRESS" });
  updateTask(database, { actorId: "agent-00000001", taskId: reportTaskId, status: "NEXT" });
  vi.setSystemTime(new Date("2026-11-03T09:00:00Z"));
  updateTask(database, { actorId: "agent-00000001", taskId: subtaskId, status: "DONE" });

  const groupedTasks = listTasks(database, { archived: false, groupedByParentTask: true });

  expect(ids(groupedTasks)).toEqual([invoiceTaskId, reportTaskId]);
  expect(groupedTasks[0]?.updatedAt).toEqual(new Date("2026-11-01T09:00:00Z"));
  expect(
    ids(listTasks(database, { archived: false, sorting: "status", groupedByParentTask: true })),
  ).toEqual([invoiceTaskId, reportTaskId]);
  expect(ids(listTasks(database, { archived: false }))).toEqual([reportTaskId, invoiceTaskId]);
});
