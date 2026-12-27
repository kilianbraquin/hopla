import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ZodError } from "zod";
import {
  listActiveTaskLinks,
  listSignaledTasks,
  recordLinkObservations,
  recordLinkObservationsOfPage,
  updateLinkObservationSeenValues,
  type LinkChecks,
  type LinkComments,
  type LinkStatus,
} from "../../src/actions/link-observations.ts";
import { removeLink, updateLink } from "../../src/actions/links.ts";
import { assignParentTask } from "../../src/actions/parent-tasks.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import { createTask, updateTask } from "../../src/actions/tasks.ts";
import { type Settings, updateSettings } from "../../src/actions/settings.ts";
import type { Database } from "../../src/database/client.ts";
import { linkObservations } from "../../src/database/schema.ts";
import { openTestDatabase } from "../test-database.ts";

const ACTOR_ID = "agent-00000001";
const PULL_REQUEST_URL = "https://github.com/acme/app/pull/12";
const ISSUE_URL = "https://acme.atlassian.net/browse/APP-7";
const REVIEW_NEEDED: LinkStatus = { service: "github", status: "reviewNeeded" };
const APPROVED: LinkStatus = { service: "github", status: "approved" };
const MERGED: LinkStatus = { service: "github", status: "merged" };
const CLOSED: LinkStatus = { service: "github", status: "closed" };
const IN_REVIEW: LinkStatus = { service: "jira", name: "In review", category: "indeterminate" };
const DONE: LinkStatus = { service: "jira", name: "Done", category: "done" };

let database: Database;
let taskId: number;

function linkIdOf(url: string): number {
  const link = listActiveTaskLinks(database).find((activeTaskLink) => activeTaskLink.url === url);
  if (link === undefined) {
    throw new Error(`No active task has the link ${url}`);
  }
  return link.id;
}

function observeStatus(url: string, value: LinkStatus): void {
  recordLinkObservations(database, {
    observations: [{ linkId: linkIdOf(url), kind: "status", value }],
  });
}

function signaledTaskIds(): number[] {
  return listSignaledTasks(database).map((task) => task.id);
}

function modificationDate(): Date {
  return getTask(database, { taskId }).updatedAt;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-03-01T09:00:00Z");
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira", "github"] });
  taskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Ship the feature",
    links: [PULL_REQUEST_URL, ISSUE_URL],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

test("the links of the active tasks are listed without the ones of the archived tasks", () => {
  createTask(database, {
    actorId: ACTOR_ID,
    title: "Shipped last month",
    status: "DONE",
    links: ["https://github.com/acme/app/pull/3"],
  });

  expect(listActiveTaskLinks(database).map((link) => link.url)).toEqual([
    PULL_REQUEST_URL,
    ISSUE_URL,
  ]);
});

test("a link observed for the first time signals nothing", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a link whose status changed signals its task with the status it had when last seen", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(listSignaledTasks(database)).toMatchObject([
    {
      id: taskId,
      title: "Ship the feature",
      signals: [
        {
          linkId: linkIdOf(PULL_REQUEST_URL),
          url: PULL_REQUEST_URL,
          kind: "status",
          value: APPROVED,
          seenValue: REVIEW_NEEDED,
          changedAt: new Date("2026-03-01T10:00:00Z"),
        },
      ],
    },
  ]);
});

test("observing the same status again keeps the date of its change", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");
  observeStatus(PULL_REQUEST_URL, APPROVED);
  vi.setSystemTime("2026-03-01T11:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(listSignaledTasks(database)[0]?.signals[0]?.changedAt).toEqual(
    new Date("2026-03-01T10:00:00Z"),
  );
});

test("a signal moves the modification date of the parent task of its task", () => {
  const releaseTaskId = createTask(database, { actorId: ACTOR_ID, title: "Publish the release" });
  assignParentTask(database, { actorId: ACTOR_ID, taskId, parentTaskId: releaseTaskId });
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(getTask(database, { taskId: releaseTaskId }).updatedAt).toEqual(
    new Date("2026-03-01T10:00:00Z"),
  );
});

test("a later change replaces the status of a signal and keeps the one last seen", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);

  observeStatus(PULL_REQUEST_URL, MERGED);

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { value: MERGED, seenValue: REVIEW_NEEDED },
  ]);
});

test("a status that comes back to the one last seen signals nothing", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);

  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a link whose status changed moves the modification date of its task", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(modificationDate()).toEqual(new Date("2026-03-01T10:00:00Z"));
});

test("a link whose status changed registers no activity of an actor on its task", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(getTask(database, { taskId }).actors).toMatchObject([
    { id: ACTOR_ID, lastActivityAt: new Date("2026-03-01T09:00:00Z") },
  ]);
});

test("a link observed for the first time keeps the modification date of its task", () => {
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);

  expect(modificationDate()).toEqual(new Date("2026-03-01T09:00:00Z"));
});

test("a status that comes back to the one last seen keeps the modification date of its task", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");
  observeStatus(PULL_REQUEST_URL, APPROVED);
  vi.setSystemTime("2026-03-01T11:00:00Z");

  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);

  expect(modificationDate()).toEqual(new Date("2026-03-01T10:00:00Z"));
});

test("a task lists the signals of each of its links, the last changed first", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(ISSUE_URL, IN_REVIEW);
  vi.setSystemTime("2026-03-01T10:00:00Z");
  observeStatus(PULL_REQUEST_URL, MERGED);
  vi.setSystemTime("2026-03-01T11:00:00Z");

  observeStatus(ISSUE_URL, DONE);

  expect(listSignaledTasks(database)[0]?.signals.map((signal) => signal.url)).toEqual([
    ISSUE_URL,
    PULL_REQUEST_URL,
  ]);
});

test("the signaled tasks go from the one whose link changed last", () => {
  const otherTaskUrl = "https://github.com/acme/app/pull/13";
  const otherTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Fix the export",
    links: [otherTaskUrl],
  });
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(otherTaskUrl, REVIEW_NEEDED);
  vi.setSystemTime("2026-03-01T10:00:00Z");
  observeStatus(otherTaskUrl, APPROVED);
  vi.setSystemTime("2026-03-01T11:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(signaledTaskIds()).toEqual([taskId, otherTaskId]);
});

test("a signal seen with its status is no longer listed", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "status", seenValue: APPROVED }],
  });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a signal seen with an earlier status is still listed", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeStatus(PULL_REQUEST_URL, MERGED);

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "status", seenValue: APPROVED }],
  });

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { value: MERGED, seenValue: APPROVED },
  ]);
});

test("giving a seen signal the status it had before lists it again", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  const linkId = linkIdOf(PULL_REQUEST_URL);
  updateLinkObservationSeenValues(database, {
    observations: [{ linkId, kind: "status", seenValue: APPROVED }],
  });

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId, kind: "status", seenValue: REVIEW_NEEDED }],
  });

  expect(signaledTaskIds()).toEqual([taskId]);
});

test("seeing a signal does not change its task", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  const { updatedAt } = getTask(database, { taskId });
  vi.setSystemTime("2026-03-02T09:00:00Z");

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "status", seenValue: APPROVED }],
  });

  expect(getTask(database, { taskId }).updatedAt).toEqual(updatedAt);
});

test("an archived task is no longer signaled", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, MERGED);

  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("an observation of an archived task signals it once it is reopened and leaves its modification date", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  const linkId = linkIdOf(PULL_REQUEST_URL);
  vi.setSystemTime("2026-03-01T10:00:00Z");
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });
  vi.setSystemTime("2026-03-01T11:00:00Z");

  recordLinkObservations(database, { observations: [{ linkId, kind: "status", value: MERGED }] });

  expect(modificationDate()).toEqual(new Date("2026-03-01T10:00:00Z"));
  expect(signaledTaskIds()).toEqual([]);
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "IN_PROGRESS" });
  expect(signaledTaskIds()).toEqual([taskId]);
});

test("a link whose URL is replaced loses what was observed of the previous one", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  const nextPullRequestUrl = "https://github.com/acme/app/pull/13";

  updateLink(database, {
    actorId: ACTOR_ID,
    taskId,
    url: PULL_REQUEST_URL,
    newUrl: nextPullRequestUrl,
  });
  observeStatus(nextPullRequestUrl, MERGED);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a removed link takes its signal with it", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);

  removeLink(database, { actorId: ACTOR_ID, taskId, url: PULL_REQUEST_URL });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("the observation of a link removed in the meantime is left out", () => {
  const linkId = linkIdOf(PULL_REQUEST_URL);
  removeLink(database, { actorId: ACTOR_ID, taskId, url: PULL_REQUEST_URL });

  recordLinkObservations(database, {
    observations: [{ linkId, kind: "status", value: APPROVED }],
  });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a disabled integration signals nothing of what it observed", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeStatus(ISSUE_URL, IN_REVIEW);
  observeStatus(ISSUE_URL, DONE);

  updateSettings(database, { enabledIntegrations: ["jira"] });

  expect(listSignaledTasks(database)[0]?.signals.map((signal) => signal.url)).toEqual([ISSUE_URL]);
});

test("an observation of a disabled integration keeps the modification date of its task", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  updateSettings(database, { enabledIntegrations: ["jira"] });
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(modificationDate()).toEqual(new Date("2026-03-01T09:00:00Z"));
});

test("the same status with its fields in another order is not a change", () => {
  observeStatus(ISSUE_URL, { service: "jira", name: "In review", category: "indeterminate" });

  observeStatus(ISSUE_URL, { category: "indeterminate", name: "In review", service: "jira" });
  expect(listSignaledTasks(database)).toEqual([]);

  observeStatus(ISSUE_URL, DONE);
  updateLinkObservationSeenValues(database, {
    observations: [
      {
        linkId: linkIdOf(ISSUE_URL),
        kind: "status",
        seenValue: { category: "done", service: "jira", name: "Done" },
      },
    ],
  });
  expect(listSignaledTasks(database)).toEqual([]);
});

test("an observation is stored with its fields in the order of the ones already stored", () => {
  const pullRequestLinkId = linkIdOf(PULL_REQUEST_URL);
  const issueLinkId = linkIdOf(ISSUE_URL);
  const latestUnansweredCommentAt = "2026-02-27T15:00:00.000Z";

  recordLinkObservations(database, {
    observations: [
      { linkId: pullRequestLinkId, kind: "status", value: APPROVED },
      {
        linkId: pullRequestLinkId,
        kind: "comments",
        value: { service: "github", latestUnansweredCommentAt },
      },
      {
        linkId: pullRequestLinkId,
        kind: "checks",
        value: { service: "github", state: "passing" },
      },
      { linkId: issueLinkId, kind: "status", value: DONE },
      {
        linkId: issueLinkId,
        kind: "comments",
        value: { service: "jira", latestUnansweredCommentAt },
      },
    ],
  });

  const storedValues = database.select({ value: linkObservations.value }).from(linkObservations);
  expect(storedValues.all().map(({ value }) => JSON.stringify(value))).toEqual(
    expect.arrayContaining([
      '{"service":"github","status":"approved"}',
      '{"service":"github","latestUnansweredCommentAt":"2026-02-27T15:00:00.000Z"}',
      '{"service":"github","state":"passing"}',
      '{"service":"jira","name":"Done","category":"done"}',
      '{"service":"jira","latestUnansweredCommentAt":"2026-02-27T15:00:00.000Z"}',
    ]),
  );
});

const GITHUB_STATUS_ONLY = {
  enabledSignalKinds: { jira: ["status", "comments"], github: ["status"] },
} satisfies Partial<Settings>;

const NO_UNANSWERED_COMMENT: LinkComments = { service: "github", latestUnansweredCommentAt: null };

function commentedAt(date: string): LinkComments {
  return { service: "github", latestUnansweredCommentAt: date };
}

function observeComments(url: string, value: LinkComments): void {
  recordLinkObservations(database, {
    observations: [{ linkId: linkIdOf(url), kind: "comments", value }],
  });
}

test("the comments of a link observed for the first time signal nothing", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a comment written after the one last seen signals its task", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T09:30:00.000Z"));

  expect(listSignaledTasks(database)).toMatchObject([
    {
      id: taskId,
      signals: [
        {
          linkId: linkIdOf(PULL_REQUEST_URL),
          kind: "comments",
          value: commentedAt("2026-03-01T09:30:00.000Z"),
          seenValue: NO_UNANSWERED_COMMENT,
          changedAt: new Date("2026-03-01T10:00:00Z"),
        },
      ],
    },
  ]);
});

test("a later comment keeps the comments last seen", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:30:00.000Z"));

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    {
      value: commentedAt("2026-03-01T08:30:00.000Z"),
      seenValue: commentedAt("2026-02-27T15:00:00.000Z"),
    },
  ]);
});

test("comments the user answered are seen at once", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("comments the user answered keep the modification date of their task", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));
  vi.setSystemTime("2026-03-01T10:00:00Z");
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));
  vi.setSystemTime("2026-03-01T11:00:00Z");

  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);

  expect(modificationDate()).toEqual(new Date("2026-03-01T10:00:00Z"));
});

test("a deleted comment that leaves only comments already seen is seen at once", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-26T15:00:00.000Z"));

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a deleted comment that leaves a comment not seen yet keeps its signal", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:30:00.000Z"));

  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    {
      value: commentedAt("2026-03-01T08:00:00.000Z"),
      seenValue: commentedAt("2026-02-27T15:00:00.000Z"),
    },
  ]);
});

test("a kind of signal that is not enabled for its integration signals nothing", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  updateSettings(database, GITHUB_STATUS_ONLY);

  expect(listSignaledTasks(database)[0]?.signals.map((signal) => signal.kind)).toEqual(["status"]);
});

test("a task whose only signals are of a kind that is not enabled is not signaled", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  updateSettings(database, GITHUB_STATUS_ONLY);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a comment written after the one last seen moves the modification date of its task", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T09:30:00.000Z"));

  expect(modificationDate()).toEqual(new Date("2026-03-01T10:00:00Z"));
});

test("an observation of a kind of signal that is not enabled keeps the modification date of its task", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  updateSettings(database, GITHUB_STATUS_ONLY);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T09:30:00.000Z"));

  expect(modificationDate()).toEqual(new Date("2026-03-01T09:00:00Z"));
});

test("a kind of signal that is enabled again lists what it observed meanwhile", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  updateSettings(database, GITHUB_STATUS_ONLY);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  updateSettings(database, {
    enabledSignalKinds: { jira: ["status", "comments"], github: ["status", "comments"] },
  });

  expect(signaledTaskIds()).toEqual([taskId]);
});

test("a link signals its status and its comments apart", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "status", seenValue: APPROVED }],
  });

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([{ kind: "comments" }]);
});

test("a signal seen with its comments is no longer listed", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  updateLinkObservationSeenValues(database, {
    observations: [
      {
        linkId: linkIdOf(PULL_REQUEST_URL),
        kind: "comments",
        seenValue: commentedAt("2026-03-01T08:00:00.000Z"),
      },
    ],
  });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("comments seen with a comment written after their latest one are not listed", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);

  updateLinkObservationSeenValues(database, {
    observations: [
      {
        linkId: linkIdOf(PULL_REQUEST_URL),
        kind: "comments",
        seenValue: commentedAt("2026-03-01T08:00:00.000Z"),
      },
    ],
  });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("giving answered comments the ones seen before does not list them again", () => {
  observeComments(PULL_REQUEST_URL, commentedAt("2026-02-27T15:00:00.000Z"));
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));
  updateLinkObservationSeenValues(database, {
    observations: [
      {
        linkId: linkIdOf(PULL_REQUEST_URL),
        kind: "comments",
        seenValue: commentedAt("2026-03-01T08:00:00.000Z"),
      },
    ],
  });
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);

  updateLinkObservationSeenValues(database, {
    observations: [
      {
        linkId: linkIdOf(PULL_REQUEST_URL),
        kind: "comments",
        seenValue: commentedAt("2026-02-27T15:00:00.000Z"),
      },
    ],
  });

  expect(listSignaledTasks(database)).toEqual([]);
});

const PASSING: LinkChecks = { service: "github", state: "passing" };
const FAILING: LinkChecks = { service: "github", state: "failing" };
const RUNNING: LinkChecks = { service: "github", state: "running" };
const NO_CHECKS: LinkChecks = { service: "github", state: "none" };

function observeChecks(url: string, value: LinkChecks): void {
  recordLinkObservations(database, {
    observations: [{ linkId: linkIdOf(url), kind: "checks", value }],
  });
}

test("checks that fail signal their task with the state last seen", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  vi.setSystemTime("2026-03-01T10:00:00Z");

  observeChecks(PULL_REQUEST_URL, FAILING);

  expect(listSignaledTasks(database)).toMatchObject([
    {
      id: taskId,
      signals: [
        {
          linkId: linkIdOf(PULL_REQUEST_URL),
          kind: "checks",
          value: FAILING,
          seenValue: PASSING,
          changedAt: new Date("2026-03-01T10:00:00Z"),
        },
      ],
    },
  ]);
});

test("checks that pass after a failure the user saw signal their task", () => {
  observeChecks(PULL_REQUEST_URL, FAILING);

  observeChecks(PULL_REQUEST_URL, PASSING);

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: PASSING, seenValue: FAILING },
  ]);
});

test("checks that pass again before their failure was seen signal nothing", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);

  observeChecks(PULL_REQUEST_URL, PASSING);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("checks seen with their state are no longer listed", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "checks", seenValue: FAILING }],
  });

  expect(listSignaledTasks(database)).toEqual([]);
});

test("checks seen with a state they no longer have are still listed", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);
  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "checks", seenValue: FAILING }],
  });
  observeChecks(PULL_REQUEST_URL, PASSING);

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "checks", seenValue: FAILING }],
  });

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: PASSING, seenValue: FAILING },
  ]);
});

test.each([RUNNING, NO_CHECKS])(
  "a failure not seen yet is no longer listed once the checks are $state",
  (unfinishedChecks) => {
    observeChecks(PULL_REQUEST_URL, PASSING);
    observeChecks(PULL_REQUEST_URL, FAILING);
    vi.setSystemTime("2026-03-01T10:00:00Z");

    observeChecks(PULL_REQUEST_URL, unfinishedChecks);

    expect(listSignaledTasks(database)).toEqual([]);
    expect(modificationDate()).toEqual(new Date("2026-03-01T09:00:00Z"));
  },
);

test("checks that ran signal the result that is not the one last seen", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);
  observeChecks(PULL_REQUEST_URL, RUNNING);

  observeChecks(PULL_REQUEST_URL, FAILING);

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: FAILING, seenValue: PASSING },
  ]);
});

test("checks that ran signal nothing when they finish with the result last seen", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);
  observeChecks(PULL_REQUEST_URL, RUNNING);

  observeChecks(PULL_REQUEST_URL, PASSING);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("the first result of checks observed while they ran signals nothing, and the next one does", () => {
  observeChecks(PULL_REQUEST_URL, NO_CHECKS);
  observeChecks(PULL_REQUEST_URL, RUNNING);

  observeChecks(PULL_REQUEST_URL, FAILING);
  expect(listSignaledTasks(database)).toEqual([]);

  observeChecks(PULL_REQUEST_URL, PASSING);
  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: PASSING, seenValue: FAILING },
  ]);
});

test("a failure seen once the checks run again is the result last seen", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);
  observeChecks(PULL_REQUEST_URL, RUNNING);
  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "checks", seenValue: FAILING }],
  });

  observeChecks(PULL_REQUEST_URL, PASSING);

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: PASSING, seenValue: FAILING },
  ]);
});

test("the checks of a link signal nothing while their kind is not enabled", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);

  updateSettings(database, GITHUB_STATUS_ONLY);

  expect(listSignaledTasks(database)).toEqual([]);
});

test("a seen value of another kind is refused and changes nothing", () => {
  observeComments(PULL_REQUEST_URL, NO_UNANSWERED_COMMENT);
  observeComments(PULL_REQUEST_URL, commentedAt("2026-03-01T08:00:00.000Z"));

  expect(() =>
    updateLinkObservationSeenValues(database, {
      observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "comments", seenValue: APPROVED }],
    }),
  ).toThrow(ZodError);
  expect(signaledTaskIds()).toEqual([taskId]);
});

function linkStatuses() {
  return getTask(database, { taskId }).linkStatuses;
}

test("a task is read with the status observed last of each of its links, signaled or not", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  observeStatus(ISSUE_URL, IN_REVIEW);
  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(linkStatuses()).toEqual([
    { url: PULL_REQUEST_URL, status: APPROVED },
    { url: ISSUE_URL, status: IN_REVIEW },
  ]);
});

test("a task is read without a status for a link whose status was never observed", () => {
  observeStatus(ISSUE_URL, IN_REVIEW);
  recordLinkObservations(database, {
    observations: [
      {
        linkId: linkIdOf(PULL_REQUEST_URL),
        kind: "comments",
        value: { service: "github", latestUnansweredCommentAt: null },
      },
    ],
  });

  expect(linkStatuses()).toEqual([{ url: ISSUE_URL, status: IN_REVIEW }]);
});

test("an archived task is read with the status observed last of each of its links", () => {
  observeStatus(PULL_REQUEST_URL, APPROVED);
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });

  expect(linkStatuses()).toEqual([{ url: PULL_REQUEST_URL, status: APPROVED }]);
});

test("a task is read without the statuses of its links of a disabled integration", () => {
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeStatus(ISSUE_URL, IN_REVIEW);
  updateSettings(database, { enabledIntegrations: ["jira"] });

  expect(linkStatuses()).toEqual([{ url: ISSUE_URL, status: IN_REVIEW }]);
});

test("the status of a page is observed for every link that leads to it, whatever its address", () => {
  const otherTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Review the feature",
    links: [
      "https://github.com/Acme/App/pull/12/files#diff-1",
      "https://github.com/acme/app/pull/1",
    ],
  });

  recordLinkObservationsOfPage(database, { url: PULL_REQUEST_URL, status: APPROVED });

  expect(linkStatuses()).toEqual([{ url: PULL_REQUEST_URL, status: APPROVED }]);
  expect(getTask(database, { taskId: otherTaskId }).linkStatuses).toEqual([
    { url: "https://github.com/Acme/App/pull/12/files#diff-1", status: APPROVED },
  ]);
});

test("the status of a page is observed for the links of an archived task too", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });

  recordLinkObservationsOfPage(database, { url: PULL_REQUEST_URL, status: APPROVED });

  expect(linkStatuses()).toEqual([{ url: PULL_REQUEST_URL, status: APPROVED }]);
});

test("a status observed with its page signals its task once, not again when it is observed later", () => {
  observeStatus(PULL_REQUEST_URL, REVIEW_NEEDED);

  recordLinkObservationsOfPage(database, { url: PULL_REQUEST_URL, status: APPROVED });

  expect(signaledTaskIds()).toEqual([taskId]);

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "status", seenValue: APPROVED }],
  });
  observeStatus(PULL_REQUEST_URL, APPROVED);

  expect(signaledTaskIds()).toEqual([]);
});

function linkChecks() {
  return getTask(database, { taskId }).linkChecks;
}

test("a task is read with the checks observed last of its pull requests, signaled or seen", () => {
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeChecks(PULL_REQUEST_URL, PASSING);
  observeChecks(PULL_REQUEST_URL, FAILING);

  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: FAILING }]);

  updateLinkObservationSeenValues(database, {
    observations: [{ linkId: linkIdOf(PULL_REQUEST_URL), kind: "checks", seenValue: FAILING }],
  });

  expect(listSignaledTasks(database)).toEqual([]);
  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: FAILING }]);
});

test("a task is read with the checks of its pull requests while their signals are not enabled", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);

  updateSettings(database, GITHUB_STATUS_ONLY);

  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: PASSING }]);
});

test.each([MERGED, CLOSED])(
  "a task is read with the checks observed last of a pull request that is $status",
  (status) => {
    observeStatus(PULL_REQUEST_URL, APPROVED);
    observeChecks(PULL_REQUEST_URL, PASSING);

    observeStatus(PULL_REQUEST_URL, status);

    expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: PASSING }]);
  },
);

test("a task is told that a pull request no longer has any check", () => {
  observeChecks(PULL_REQUEST_URL, FAILING);
  observeChecks(PULL_REQUEST_URL, NO_CHECKS);

  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: NO_CHECKS }]);
});

test("an archived task is read with the checks observed last of its pull requests", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });

  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: PASSING }]);
});

test("checks observed with their page while their task is archived are the ones it is reopened with, signaled", () => {
  observeStatus(PULL_REQUEST_URL, APPROVED);
  observeChecks(PULL_REQUEST_URL, PASSING);
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });

  recordLinkObservationsOfPage(database, {
    url: PULL_REQUEST_URL,
    status: APPROVED,
    checks: FAILING,
  });
  expect(signaledTaskIds()).toEqual([]);
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "IN_PROGRESS" });

  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: FAILING }]);
  expect(signaledTaskIds()).toEqual([taskId]);
});

test("a page read without checks leaves the ones observed last", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);

  recordLinkObservationsOfPage(database, { url: PULL_REQUEST_URL, status: APPROVED });

  expect(linkChecks()).toEqual([{ url: PULL_REQUEST_URL, checks: PASSING }]);
});

test("a task is read without the checks of its links while their integration is disabled", () => {
  observeChecks(PULL_REQUEST_URL, PASSING);
  updateSettings(database, { enabledIntegrations: ["jira"] });

  expect(linkChecks()).toEqual([]);
});
