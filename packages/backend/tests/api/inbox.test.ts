import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  listActiveTaskLinks,
  recordLinkObservations,
  type LinkStatus,
} from "../../src/actions/link-observations.ts";
import { updateSettings } from "../../src/actions/settings.ts";
import { replaceTaskSuggestions } from "../../src/actions/task-suggestions.ts";
import { createTask } from "../../src/actions/tasks.ts";
import { createInboxRoutes } from "../../src/api/inbox-routes.ts";
import type { Database } from "../../src/database/client.ts";
import type { GithubPullRequestObservationsReading } from "../../src/integrations/github/pull-request-observations.ts";
import { createSynchronizedGithub } from "../../src/integrations/github/synchronized-integration.ts";
import { createSynchronizedJira } from "../../src/integrations/jira/synchronized-integration.ts";
import { createSynchronizer } from "../../src/synchronization/synchronizer.ts";
import { openTestDatabase } from "../test-database.ts";

const PULL_REQUEST_URL = "https://github.com/acme/web/pull/12";
const ISSUE_URL = "https://acme.atlassian.net/browse/APP-9";
const REVIEW_NEEDED: LinkStatus = { service: "github", status: "reviewNeeded" };
const APPROVED: LinkStatus = { service: "github", status: "approved" };

let database: Database;
let routes: ReturnType<typeof createInboxRoutes>;
let taskId: number;
let pullRequestLinkId: number;
let pullRequestObservationsReading: GithubPullRequestObservationsReading;

async function getInbox() {
  const response = await routes.request("/inbox");
  expect(response.status).toBe(200);
  return response.json();
}

async function patch(path: string, body: unknown): Promise<Response> {
  return routes.request(path, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function observePullRequestStatus(value: LinkStatus): void {
  recordLinkObservations(database, {
    observations: [{ linkId: pullRequestLinkId, kind: "status", value }],
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-03-01T09:00:00Z");
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["github", "jira"] });
  taskId = createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the feature",
    status: "NEXT",
    links: [PULL_REQUEST_URL],
  });
  const [pullRequestLink] = listActiveTaskLinks(database);
  if (pullRequestLink === undefined) {
    throw new Error("The task has no link");
  }
  pullRequestLinkId = pullRequestLink.id;
  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      { status: "approved", latestUnansweredCommentAt: null, checksState: "none" },
    ],
  };
  routes = createInboxRoutes(
    database,
    createSynchronizer(database, [
      createSynchronizedGithub({
        readGhToken: async () => ({ status: "found", token: "gho_token" }),
        readPullRequestObservations: async () => pullRequestObservationsReading,
        readReviewRequestedPullRequests: async () => ({ status: "found", pullRequests: [] }),
      }),
      createSynchronizedJira({
        readApiToken: async () => undefined,
        readIssueObservations: async () => ({ status: "found", issueObservations: [] }),
        readAssignedIssues: async () => ({ status: "found", issues: [] }),
      }),
    ]),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

test("GET /inbox returns nothing to handle and no synchronization before the first one", async () => {
  expect(await getInbox()).toEqual({
    signaledTasks: [],
    taskSuggestions: [],
    synchronization: null,
  });
});

test("GET /inbox returns the signaled tasks with their signals and the task suggestions", async () => {
  observePullRequestStatus(REVIEW_NEEDED);
  observePullRequestStatus(APPROVED);
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [{ url: ISSUE_URL, title: "Export the invoices" }],
  });

  expect(await getInbox()).toMatchObject({
    signaledTasks: [
      {
        id: taskId,
        title: "Ship the feature",
        status: "NEXT",
        signals: [
          {
            linkId: pullRequestLinkId,
            url: PULL_REQUEST_URL,
            kind: "status",
            value: APPROVED,
            seenValue: REVIEW_NEEDED,
            changedAt: "2026-03-01T09:00:00.000Z",
          },
        ],
      },
    ],
    taskSuggestions: [{ url: ISSUE_URL, integrationId: "jira", title: "Export the invoices" }],
  });
});

test("POST /inbox/synchronization synchronizes and GET /inbox tells what came of it", async () => {
  observePullRequestStatus(REVIEW_NEEDED);

  const response = await routes.request("/inbox/synchronization", { method: "POST" });

  expect(response.status).toBe(204);
  const inbox = await getInbox();
  expect(inbox.synchronization).toEqual({
    finishedAt: "2026-03-01T09:00:00.000Z",
    github: "synchronized",
    jira: "notConnected",
  });
  expect(inbox.signaledTasks).toMatchObject([{ id: taskId, signals: [{ value: APPROVED }] }]);
});

test("PATCH /inbox/link-observations sees a signal, and shows it again with the status it had", async () => {
  observePullRequestStatus(REVIEW_NEEDED);
  observePullRequestStatus(APPROVED);

  const seen = await patch("/inbox/link-observations", {
    observations: [{ linkId: pullRequestLinkId, kind: "status", seenValue: APPROVED }],
  });
  expect(seen.status).toBe(204);
  expect((await getInbox()).signaledTasks).toEqual([]);

  const shownAgain = await patch("/inbox/link-observations", {
    observations: [{ linkId: pullRequestLinkId, kind: "status", seenValue: REVIEW_NEEDED }],
  });
  expect(shownAgain.status).toBe(204);
  expect((await getInbox()).signaledTasks).toMatchObject([{ id: taskId }]);
});

test("PATCH /inbox/link-observations answers 400 for a status no service has", async () => {
  const response = await patch("/inbox/link-observations", {
    observations: [
      {
        linkId: pullRequestLinkId,
        kind: "status",
        seenValue: { service: "github", status: "open" },
      },
    ],
  });

  expect(response.status).toBe(400);
});

test("PATCH /inbox/link-observations answers 400 for a seen value of another kind", async () => {
  const response = await patch("/inbox/link-observations", {
    observations: [{ linkId: pullRequestLinkId, kind: "comments", seenValue: APPROVED }],
  });

  expect(response.status).toBe(400);
});

test("PATCH /inbox/task-suggestions ignores suggestions and restores them", async () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [{ url: ISSUE_URL, title: "Export the invoices" }],
  });

  const ignored = await patch("/inbox/task-suggestions", { urls: [ISSUE_URL], ignored: true });
  expect(ignored.status).toBe(204);
  expect((await getInbox()).taskSuggestions).toEqual([]);

  const restored = await patch("/inbox/task-suggestions", { urls: [ISSUE_URL], ignored: false });
  expect(restored.status).toBe(204);
  expect((await getInbox()).taskSuggestions).toMatchObject([{ url: ISSUE_URL }]);
});

test("PATCH /inbox/task-suggestions marks suggestions as seen, which GET /inbox tells", async () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [{ url: ISSUE_URL, title: "Export the invoices" }],
  });
  expect((await getInbox()).taskSuggestions).toMatchObject([{ url: ISSUE_URL, seen: false }]);

  const response = await patch("/inbox/task-suggestions", { urls: [ISSUE_URL], seen: true });

  expect(response.status).toBe(204);
  expect((await getInbox()).taskSuggestions).toMatchObject([{ url: ISSUE_URL, seen: true }]);
});

test("PATCH /inbox/task-suggestions answers 400 without telling what to change", async () => {
  const response = await patch("/inbox/task-suggestions", { urls: [ISSUE_URL] });

  expect(response.status).toBe(400);
});
