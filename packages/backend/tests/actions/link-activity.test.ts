import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { listFollowedLinks } from "../../src/actions/followed-links.ts";
import {
  type LinkEventReading,
  recordLinkEvents,
  updateLinkEvents,
} from "../../src/actions/link-events.ts";
import { updateJiraConnection } from "../../src/actions/jira-connection.ts";
import { addLink, removeLink, updateLink } from "../../src/actions/links.ts";
import { type LinkActivityIntegrationId, updateSettings } from "../../src/actions/settings.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import { createTask, deleteTask, updateTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { followedLinks, linkEvents } from "../../src/database/schema.ts";
import { openTestDatabase } from "../test-database.ts";

const PULL_REQUEST_URL = "https://github.com/acme/app/pull/12";
const NEXT_PULL_REQUEST_URL = "https://github.com/acme/app/pull/13";
const ISSUE_URL = "https://acme.atlassian.net/browse/APP-7";
const ISSUE_URL_OF_ANOTHER_SITE = "https://other.atlassian.net/browse/APP-7";
const DESIGN_URL = "https://www.figma.com/design/abc/Checkout";
const WAIT_START = new Date("2027-01-04T09:00:00Z");
const LINK_ACTIVITY = { kind: "linkActivity" } as const;

let database: Database;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: WAIT_START });
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira", "github"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function createTaskWaitingForLinkActivity(links = [PULL_REQUEST_URL, DESIGN_URL]): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the feature",
    status: "WAITING",
    waitingFor: LINK_ACTIVITY,
    links,
  });
}

function listFollowedUrls(): string[] {
  return listFollowedLinks(database, { integrationId: "github" }).map(({ url }) => url);
}

function recordEventsOfFirstFollowedLink(
  events: LinkEventReading[],
  integrationId: LinkActivityIntegrationId = "github",
): void {
  const [followedLink] = listFollowedLinks(database, { integrationId });
  if (followedLink === undefined) {
    throw new Error("No link is followed");
  }
  const { linkId, followedSince } = followedLink;
  recordLinkEvents(database, { linkId, followedSince, lastReadPosition: "c0ffee", events });
}

function createEvent(
  externalId: string,
  event: LinkEventReading["event"],
  author: LinkEventReading["author"] = { name: "ada", isBot: false },
): LinkEventReading {
  return { externalId, event, author, occurredAt: new Date("2027-01-04T10:00:00Z") };
}

function listLinksOfWaitingFor(taskId: number) {
  const { waitingFor } = getTask(database, { taskId });
  if (waitingFor?.kind !== "linkActivity") {
    throw new Error("The task does not wait for the activity of its links");
  }
  return waitingFor.links;
}

function listUrlsOfWaitingFor(taskId: number): string[] {
  return listLinksOfWaitingFor(taskId).map(({ url }) => url);
}

function listEvents(taskId: number) {
  return listLinksOfWaitingFor(taskId).flatMap(({ events }) => events);
}

function listEventKinds(taskId: number): string[] {
  return listEvents(taskId).map(({ kind }) => kind);
}

function listEventIds(taskId: number): number[] {
  return listEvents(taskId).map(({ id }) => id);
}

test("a task that waits for the activity of its links tells the one of its pull requests alone", () => {
  const taskId = createTaskWaitingForLinkActivity();

  expect(getTask(database, { taskId }).waitingFor).toEqual({
    kind: "linkActivity",
    links: [{ url: PULL_REQUEST_URL, events: [] }],
  });
  expect(listFollowedLinks(database, { integrationId: "github" })).toMatchObject([
    { url: PULL_REQUEST_URL, followedSince: WAIT_START, lastReadPosition: null },
  ]);
});

test("a link that no integration reads is not followed", () => {
  const taskId = createTaskWaitingForLinkActivity([DESIGN_URL]);
  addLink(database, { actorId: "agent-00000001", taskId, url: `${DESIGN_URL}?v=2` });

  expect(database.select().from(followedLinks).all()).toEqual([]);
});

test("a link whose address changes during the wait is followed only while an integration reads it", () => {
  const taskId = createTaskWaitingForLinkActivity([DESIGN_URL]);
  const actorId = "agent-00000001";

  updateLink(database, { actorId, taskId, url: DESIGN_URL, newUrl: PULL_REQUEST_URL });
  expect(listFollowedUrls()).toEqual([PULL_REQUEST_URL]);

  updateLink(database, { actorId, taskId, url: PULL_REQUEST_URL, newUrl: DESIGN_URL });
  expect(database.select().from(followedLinks).all()).toEqual([]);
});

test("only the links that an integration reads are followed once their task starts to wait for their activity", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the feature",
    links: [PULL_REQUEST_URL, DESIGN_URL],
  });
  expect(listFollowedUrls()).toEqual([]);

  updateTask(database, {
    actorId: "agent-00000001",
    taskId,
    status: "WAITING",
    waitingFor: LINK_ACTIVITY,
  });

  expect(listFollowedUrls()).toEqual([PULL_REQUEST_URL]);
  expect(database.select().from(followedLinks).all()).toHaveLength(1);
});

test("a task without a link that an integration reads can wait for the activity of its links, and tells the one of a pull request it is given later", () => {
  const taskId = createTaskWaitingForLinkActivity([DESIGN_URL]);
  expect(getTask(database, { taskId }).waitingFor).toEqual({ kind: "linkActivity", links: [] });

  addLink(database, { actorId: "agent-00000001", taskId, url: PULL_REQUEST_URL });

  expect(getTask(database, { taskId }).waitingFor).toEqual({
    kind: "linkActivity",
    links: [{ url: PULL_REQUEST_URL, events: [] }],
  });
});

test("a link added, changed or removed during the wait is followed accordingly", () => {
  const taskId = createTaskWaitingForLinkActivity();
  const actorId = "agent-00000001";

  addLink(database, { actorId, taskId, url: NEXT_PULL_REQUEST_URL });
  expect(listFollowedUrls()).toEqual([PULL_REQUEST_URL, NEXT_PULL_REQUEST_URL]);

  removeLink(database, { actorId, taskId, url: NEXT_PULL_REQUEST_URL });
  recordEventsOfFirstFollowedLink([createEvent("review-1", { kind: "comment" })]);
  updateLink(database, { actorId, taskId, url: PULL_REQUEST_URL, newUrl: NEXT_PULL_REQUEST_URL });
  expect(listFollowedUrls()).toEqual([NEXT_PULL_REQUEST_URL]);
  expect(listEventKinds(taskId)).toEqual([]);
});

test.each([
  { status: "IN_PROGRESS" },
  { waitingFor: null },
  { waitingFor: { kind: "date", date: "2027-10-01" } },
] as const)("the change %o ends the follow-up of the links and forgets their events", (change) => {
  const taskId = createTaskWaitingForLinkActivity();
  recordEventsOfFirstFollowedLink([createEvent("comment-1", { kind: "comment" })]);

  updateTask(database, { actorId: "agent-00000001", taskId, ...change });

  expect(database.select().from(followedLinks).all()).toEqual([]);
  expect(database.select().from(linkEvents).all()).toEqual([]);
});

test("a deleted task takes its followed links and their events with it", () => {
  const taskId = createTaskWaitingForLinkActivity();
  recordEventsOfFirstFollowedLink([createEvent("comment-1", { kind: "comment" })]);

  deleteTask(database, { actorId: "agent-00000001", taskId });

  expect(database.select().from(followedLinks).all()).toEqual([]);
  expect(database.select().from(linkEvents).all()).toEqual([]);
});

test("waiting again for the same activity keeps the events, and resuming the task first starts over", () => {
  const taskId = createTaskWaitingForLinkActivity();
  const wait = {
    actorId: "agent-00000001",
    taskId,
    status: "WAITING",
    waitingFor: LINK_ACTIVITY,
  } as const;
  recordEventsOfFirstFollowedLink([createEvent("comment-1", { kind: "comment" })]);

  updateTask(database, wait);
  expect(listEventKinds(taskId)).toEqual(["comment"]);

  updateTask(database, { actorId: "agent-00000001", taskId, status: "IN_PROGRESS" });
  vi.setSystemTime(new Date("2027-01-05T09:00:00Z"));
  updateTask(database, wait);
  expect(listEventKinds(taskId)).toEqual([]);
  expect(listFollowedLinks(database, { integrationId: "github" })).toMatchObject([
    { followedSince: new Date("2027-01-05T09:00:00Z"), lastReadPosition: null },
  ]);
});

test("the events of a link tell who did what, the oldest first, and change no modification date", () => {
  const taskId = createTaskWaitingForLinkActivity();
  const { updatedAt } = getTask(database, { taskId });
  vi.setSystemTime(new Date("2027-01-04T12:00:00Z"));

  recordEventsOfFirstFollowedLink([
    {
      ...createEvent("checks-1", { kind: "failedChecks" }, null),
      occurredAt: new Date("2027-01-04T11:00:00Z"),
    },
    createEvent("review-1", { kind: "review", decision: "approved" }),
  ]);

  const task = getTask(database, { taskId });
  expect(task.waitingFor).toEqual({
    kind: "linkActivity",
    links: [
      {
        url: PULL_REQUEST_URL,
        events: [
          {
            id: expect.any(Number),
            kind: "review",
            decision: "approved",
            author: { name: "ada", isBot: false },
            occurredAt: new Date("2027-01-04T10:00:00Z"),
          },
          {
            id: expect.any(Number),
            kind: "failedChecks",
            author: null,
            occurredAt: new Date("2027-01-04T11:00:00Z"),
          },
        ],
      },
    ],
  });
  expect(task.updatedAt).toEqual(updatedAt);
});

test("an event read twice is recorded once, and the position of the last reading is kept", () => {
  const taskId = createTaskWaitingForLinkActivity();

  recordEventsOfFirstFollowedLink([createEvent("comment-1", { kind: "comment" })]);
  recordEventsOfFirstFollowedLink([
    createEvent("comment-1", { kind: "comment" }),
    createEvent("commits-1", { kind: "commits" }),
  ]);

  expect(listEventKinds(taskId)).toEqual(["comment", "commits"]);
  expect(listFollowedLinks(database, { integrationId: "github" })).toMatchObject([
    { lastReadPosition: "c0ffee" },
  ]);
});

test("a seen event is no longer told, even once read again, and what came in the meantime still is", () => {
  const taskId = createTaskWaitingForLinkActivity();
  const comment = createEvent("comment-1", { kind: "comment" });
  recordEventsOfFirstFollowedLink([comment]);
  const shownEventIds = listEventIds(taskId);
  const { updatedAt } = getTask(database, { taskId });
  recordEventsOfFirstFollowedLink([comment, createEvent("commits-1", { kind: "commits" })]);

  updateLinkEvents(database, { ids: shownEventIds, seen: true });
  recordEventsOfFirstFollowedLink([comment]);

  expect(listEventKinds(taskId)).toEqual(["commits"]);
  expect(getTask(database, { taskId }).updatedAt).toEqual(updatedAt);
});

test("the seen events that are marked as not seen again are told again, and no other one", () => {
  const taskId = createTaskWaitingForLinkActivity();
  recordEventsOfFirstFollowedLink([createEvent("comment-1", { kind: "comment" })]);
  updateLinkEvents(database, { ids: listEventIds(taskId), seen: true });
  recordEventsOfFirstFollowedLink([createEvent("commits-1", { kind: "commits" })]);
  const shownEventIds = listEventIds(taskId);

  updateLinkEvents(database, { ids: shownEventIds, seen: true });
  expect(listEventKinds(taskId)).toEqual([]);

  updateLinkEvents(database, { ids: shownEventIds, seen: false });
  expect(listEventKinds(taskId)).toEqual(["commits"]);
});

test("the events read for a wait that has started again in the meantime are not recorded", () => {
  const taskId = createTaskWaitingForLinkActivity();
  const [followedLink] = listFollowedLinks(database, { integrationId: "github" });
  updateTask(database, { actorId: "agent-00000001", taskId, status: "IN_PROGRESS" });
  vi.setSystemTime(new Date("2027-01-05T09:00:00Z"));
  updateTask(database, {
    actorId: "agent-00000001",
    taskId,
    status: "WAITING",
    waitingFor: LINK_ACTIVITY,
  });

  recordLinkEvents(database, {
    linkId: followedLink?.linkId ?? 0,
    followedSince: WAIT_START,
    lastReadPosition: "c0ffee",
    events: [createEvent("comment-1", { kind: "comment" })],
  });

  expect(listEventKinds(taskId)).toEqual([]);
  expect(listFollowedLinks(database, { integrationId: "github" })).toMatchObject([
    { lastReadPosition: null },
  ]);
});

test.each([
  [
    ["comments"],
    true,
    ["comment by ada", "review by ada", "comment by renovate", "review by renovate"],
  ],
  [["comments"], false, ["comment by ada", "review by ada"]],
  [
    ["commits"],
    true,
    ["review by ada", "commits by ada", "review by renovate", "commits by renovate"],
  ],
  [["commits"], false, ["review by ada", "commits by ada"]],
  [["failedChecks"], false, ["review by ada", "failedChecks"]],
  [[], true, ["review by ada", "review by renovate"]],
  [[], false, ["review by ada"]],
] as const)(
  "the enabled activity %j, with the one of bots enabled: %s, tells its events and the reviews, without the ones of bots when it is not, and always a change of status",
  (github, isGithubBotActivityEnabled, toldEvents) => {
    const renovate = { name: "renovate", isBot: true };
    const taskId = createTaskWaitingForLinkActivity();
    const approval = { kind: "review", decision: "approved" } as const;
    recordEventsOfFirstFollowedLink([
      createEvent("1", { kind: "comment" }),
      createEvent("2", approval),
      createEvent("3", { kind: "commits" }),
      createEvent("4", { kind: "failedChecks" }, null),
      createEvent("5", { kind: "comment" }, renovate),
      createEvent("6", approval, renovate),
      createEvent("7", { kind: "commits" }, renovate),
      createEvent("8", { kind: "statusChange", newStatus: "merged" }),
      createEvent("9", { kind: "statusChange", newStatus: "closed" }, renovate),
    ]);

    updateSettings(database, {
      enabledLinkActivity: { jira: [], github: [...github] },
      isBotActivityEnabled: { jira: false, github: isGithubBotActivityEnabled },
    });

    expect(
      listEvents(taskId).map(({ kind, author }) =>
        author === null ? kind : `${kind} by ${author.name}`,
      ),
    ).toEqual([...toldEvents, "statusChange by ada", "statusChange by renovate"]);
  },
);

test.each([
  [["comments"], true, ["comment by ada", "comment by automation"]],
  [["comments"], false, ["comment by ada"]],
  [["contentChanges"], false, ["contentChange by ada"]],
  [["statusChanges"], false, ["statusChange by ada", "statusChange by automation"]],
  [[], true, []],
] as const)(
  "the enabled activity %j of Jira, with the one of bots enabled: %s, tells its events, without the ones of bots when it is not, but for a change of status",
  (jira, isJiraBotActivityEnabled, toldEvents) => {
    const automation = { name: "automation", isBot: true };
    updateJiraConnection(database, { site: "Acme.atlassian.net", email: "ada@acme.test" });
    const taskId = createTaskWaitingForLinkActivity([ISSUE_URL]);
    recordEventsOfFirstFollowedLink(
      [
        createEvent("1", { kind: "comment" }),
        createEvent("2", { kind: "contentChange", changedField: "title" }),
        createEvent("3", { kind: "statusChange", newStatus: "In Review" }),
        createEvent("4", { kind: "comment" }, automation),
        createEvent("5", { kind: "statusChange", newStatus: "Done" }, automation),
      ],
      "jira",
    );

    updateSettings(database, {
      enabledLinkActivity: { jira: [...jira], github: [] },
      isBotActivityEnabled: { jira: isJiraBotActivityEnabled, github: false },
    });

    expect(listEvents(taskId).map(({ kind, author }) => `${kind} by ${author?.name}`)).toEqual(
      toldEvents,
    );
  },
);

test("the followed links are not told while their integration is disabled", () => {
  const taskId = createTaskWaitingForLinkActivity();
  recordEventsOfFirstFollowedLink([createEvent("comment-1", { kind: "comment" })]);

  updateSettings(database, { enabledIntegrations: [] });
  expect(getTask(database, { taskId }).waitingFor).toEqual({ kind: "linkActivity", links: [] });

  updateSettings(database, { enabledIntegrations: ["github"] });
  expect(listEventKinds(taskId)).toEqual(["comment"]);
});

test("an issue is told among the followed links only while Jira is connected to its site", () => {
  const taskId = createTaskWaitingForLinkActivity([
    ISSUE_URL,
    ISSUE_URL_OF_ANOTHER_SITE,
    PULL_REQUEST_URL,
  ]);
  expect(listUrlsOfWaitingFor(taskId)).toEqual([PULL_REQUEST_URL]);

  updateJiraConnection(database, { site: "Acme.atlassian.net", email: "ada@acme.test" });
  expect(listUrlsOfWaitingFor(taskId)).toEqual([ISSUE_URL, PULL_REQUEST_URL]);

  updateJiraConnection(database, { site: "other.atlassian.net", email: "ada@acme.test" });
  expect(listUrlsOfWaitingFor(taskId)).toEqual([ISSUE_URL_OF_ANOTHER_SITE, PULL_REQUEST_URL]);
});

test("a task that waits for nothing tells the links whose activity it could wait for", () => {
  const taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the feature",
    links: [ISSUE_URL, ISSUE_URL_OF_ANOTHER_SITE, PULL_REQUEST_URL, DESIGN_URL],
  });
  expect(getTask(database, { taskId }).followableUrls).toEqual([PULL_REQUEST_URL]);

  updateJiraConnection(database, { site: "Acme.atlassian.net", email: "ada@acme.test" });
  expect(getTask(database, { taskId }).followableUrls).toEqual([ISSUE_URL, PULL_REQUEST_URL]);

  updateSettings(database, { enabledIntegrations: ["github"] });
  expect(getTask(database, { taskId }).followableUrls).toEqual([PULL_REQUEST_URL]);
});
