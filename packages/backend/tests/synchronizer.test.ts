import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { listFollowedLinks } from "../src/actions/followed-links.ts";
import { updateJiraConnection } from "../src/actions/jira-connection.ts";
import type { LinkEventReading, LinkReading } from "../src/actions/link-events.ts";
import { type LinkActivityIntegrationId, updateSettings } from "../src/actions/settings.ts";
import { getTask } from "../src/actions/task-queries.ts";
import { listTaskSuggestions } from "../src/actions/task-suggestions.ts";
import { createTask } from "../src/actions/tasks.ts";
import type { Database } from "../src/database/client.ts";
import { settings } from "../src/database/schema.ts";
import type {
  GithubPullRequestActivitiesReading,
  readPullRequestActivities,
} from "../src/integrations/github/pull-request-activity.ts";
import type { GithubReviewRequestedPullRequestsReading } from "../src/integrations/github/review-requested-pull-requests.ts";
import type { GhTokenReading } from "../src/integrations/github/token.ts";
import type {
  JiraIssueActivitiesReading,
  readIssueActivities,
} from "../src/integrations/jira/issue-activity.ts";
import type { JiraAssignedIssuesReading } from "../src/integrations/jira/issues.ts";
import { createSynchronizedGithub } from "../src/integrations/github/synchronized-integration.ts";
import type { JiraCredentials } from "../src/integrations/jira/requests.ts";
import { createSynchronizedJira } from "../src/integrations/jira/synchronized-integration.ts";
import { createSynchronizer } from "../src/synchronization/synchronizer.ts";
import { openTestDatabase } from "./test-database.ts";

const EXPORT_ROUTE_PULL_REQUEST = {
  url: "https://github.com/acme/api/pull/87",
  title: "Add the export route",
};

let database: Database;
let apiToken: string | undefined;
let ghTokenReading: GhTokenReading;
let githubReadingTokens: string[];
let reviewRequestedPullRequestsReading: GithubReviewRequestedPullRequestsReading;
let pullRequestActivitiesReading: GithubPullRequestActivitiesReading;
let followedPullRequests: Parameters<typeof readPullRequestActivities>[1];
let assignedIssuesReading: JiraAssignedIssuesReading;
let jiraReadingCredentials: JiraCredentials[];
let issueActivitiesReading: JiraIssueActivitiesReading;
let followedIssues: Parameters<typeof readIssueActivities>[1];

function createTestSynchronizer() {
  return createSynchronizer(database, [
    createSynchronizedGithub({
      readGhToken: async () => ghTokenReading,
      readPullRequestActivities: async (_token, pullRequests) => {
        followedPullRequests = pullRequests;
        return pullRequestActivitiesReading;
      },
      readReviewRequestedPullRequests: async (token) => {
        githubReadingTokens.push(token);
        return reviewRequestedPullRequestsReading;
      },
    }),
    createSynchronizedJira({
      readApiToken: async () => apiToken,
      readAssignedIssues: async (credentials) => {
        jiraReadingCredentials.push(credentials);
        return assignedIssuesReading;
      },
      readIssueActivities: async (_credentials, issues) => {
        followedIssues = issues;
        return issueActivitiesReading;
      },
    }),
  ]);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-03-01T09:00:00Z");
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira", "github"] });
  updateJiraConnection(database, { site: "acme.atlassian.net", email: "ada@acme.test" });
  apiToken = "secret-token";
  ghTokenReading = { status: "found", token: "gho_token" };
  githubReadingTokens = [];
  reviewRequestedPullRequestsReading = { status: "found", pullRequests: [] };
  pullRequestActivitiesReading = { status: "found", linkReadings: [] };
  followedPullRequests = [];
  assignedIssuesReading = { status: "found", issues: [] };
  jiraReadingCredentials = [];
  issueActivitiesReading = { status: "found", linkReadings: [] };
  followedIssues = [];
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("a synchronization reads Jira with the cloud id of its connection", async () => {
  const connection = {
    site: "acme.atlassian.net",
    email: "ada@acme.test",
    cloudId: "0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b",
  };
  updateJiraConnection(database, connection);

  await createTestSynchronizer().synchronize();

  expect(jiraReadingCredentials).toEqual([{ ...connection, apiToken: "secret-token" }]);
});

test("the issues assigned to the account become the suggestions of Jira", async () => {
  assignedIssuesReading = {
    status: "found",
    issues: [{ key: "APP-9", summary: "Export the invoices" }],
  };

  await createTestSynchronizer().synchronize();

  expect(listTaskSuggestions(database)).toEqual([
    {
      url: "https://acme.atlassian.net/browse/APP-9",
      integrationId: "jira",
      seen: false,
      title: "Export the invoices",
    },
  ]);
});

test("the pull requests whose review is asked of the account become the suggestions of GitHub", async () => {
  reviewRequestedPullRequestsReading = {
    status: "found",
    pullRequests: [EXPORT_ROUTE_PULL_REQUEST],
  };

  await createTestSynchronizer().synchronize();

  expect(listTaskSuggestions(database)).toEqual([
    { ...EXPORT_ROUTE_PULL_REQUEST, integrationId: "github", seen: false },
  ]);
});

function createTaskWaitingForLinkActivity(links: string[]): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the export",
    status: "WAITING",
    waitingFor: { kind: "linkActivity" },
    links,
  });
}

function createTaskWaitingForPullRequests(numbers: number[]): number {
  return createTaskWaitingForLinkActivity(
    numbers.map((number) => `https://github.com/acme/api/pull/${number}`),
  );
}

function createLinkReading(
  integrationId: LinkActivityIntegrationId,
  url: string,
  reading: Pick<LinkReading, "lastReadPosition" | "events">,
): LinkReading {
  const followedLink = listFollowedLinks(database, { integrationId }).find(
    (link) => link.url === url,
  );
  if (followedLink === undefined) {
    throw new Error(`No task follows ${url}`);
  }
  const { linkId, followedSince } = followedLink;
  return { linkId, followedSince, ...reading };
}

const APPROVAL: LinkEventReading = {
  externalId: "approval",
  event: { kind: "review", decision: "approved" },
  author: { name: "ada", isBot: false },
  occurredAt: new Date("2026-03-01T09:02:00Z"),
};

function createApprovalReading(pullRequestNumber: number): LinkReading {
  return createLinkReading("github", `https://github.com/acme/api/pull/${pullRequestNumber}`, {
    lastReadPosition: "c0ffee",
    events: [APPROVAL],
  });
}

test("the activity of the followed pull requests is recorded, and the next reading starts where the last one stopped", async () => {
  const taskId = createTaskWaitingForPullRequests([87, 88]);
  const synchronizer = createTestSynchronizer();
  pullRequestActivitiesReading = { status: "found", linkReadings: [createApprovalReading(88)] };

  await synchronizer.synchronize();
  await synchronizer.synchronize();

  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    links: [
      { url: "https://github.com/acme/api/pull/87", events: [] },
      {
        url: "https://github.com/acme/api/pull/88",
        events: [{ kind: "review", decision: "approved", author: { name: "ada" } }],
      },
    ],
  });
  expect(followedPullRequests).toMatchObject([
    { reference: { owner: "acme", repository: "api", number: 87 }, lastReadPosition: null },
    { reference: { owner: "acme", repository: "api", number: 88 }, lastReadPosition: "c0ffee" },
  ]);
});

test("the activity of the followed issues is recorded, without reading the ones of another site", async () => {
  const issueUrl = "https://acme.atlassian.net/browse/APP-9";
  const issueUrlOfAnotherSite = "https://other.atlassian.net/browse/APP-9";
  const taskId = createTaskWaitingForLinkActivity([issueUrl, issueUrlOfAnotherSite]);
  const issueReading = createLinkReading("jira", issueUrl, {
    lastReadPosition: null,
    events: [
      {
        externalId: "comment:10042",
        event: { kind: "comment" },
        author: { name: "Grace Roy", isBot: false },
        occurredAt: new Date("2026-03-01T09:02:00Z"),
      },
    ],
  });
  issueActivitiesReading = { status: "found", linkReadings: [issueReading] };

  await createTestSynchronizer().synchronize();

  const { linkId, followedSince } = issueReading;
  expect(followedIssues).toEqual([{ linkId, followedSince, key: "APP-9" }]);
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    links: [
      {
        url: issueUrl,
        events: [{ kind: "comment", author: { name: "Grace Roy" } }],
      },
      { url: issueUrlOfAnotherSite, events: [] },
    ],
  });
});

test("a failed reading of the followed pull requests keeps what was told of them", async () => {
  const taskId = createTaskWaitingForPullRequests([87]);
  const synchronizer = createTestSynchronizer();
  pullRequestActivitiesReading = { status: "found", linkReadings: [createApprovalReading(87)] };
  await synchronizer.synchronize();

  pullRequestActivitiesReading = { status: "unreachable" };
  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({ github: "unreachable" });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    links: [{ events: [{ kind: "review" }] }],
  });
});

test("the suggestions and the activity of the links are recorded even when the reading of the other fails", async () => {
  const taskId = createTaskWaitingForPullRequests([87]);
  const synchronizer = createTestSynchronizer();
  const suggestedPullRequest = { url: "https://github.com/acme/web/pull/9", title: "Fix the menu" };

  reviewRequestedPullRequestsReading = { status: "found", pullRequests: [suggestedPullRequest] };
  pullRequestActivitiesReading = { status: "unreachable" };
  await synchronizer.synchronize();
  expect(synchronizer.getLastSynchronization()).toMatchObject({ github: "unreachable" });
  expect(listTaskSuggestions(database)).toMatchObject([suggestedPullRequest]);

  reviewRequestedPullRequestsReading = { status: "refused" };
  pullRequestActivitiesReading = { status: "found", linkReadings: [createApprovalReading(87)] };
  await synchronizer.synchronize();
  expect(synchronizer.getLastSynchronization()).toMatchObject({ github: "refused" });
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    links: [{ events: [{ kind: "review" }] }],
  });
});

test("a synchronization tells when it finished and what came of each enabled integration", async () => {
  const synchronizer = createTestSynchronizer();
  expect(synchronizer.getLastSynchronization()).toBeNull();

  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toEqual({
    finishedAt: new Date("2026-03-01T09:00:00Z"),
    github: "synchronized",
    jira: "synchronized",
  });
});

test("a disabled integration is neither read nor told", async () => {
  updateSettings(database, { enabledIntegrations: ["github"] });
  const synchronizer = createTestSynchronizer();

  await synchronizer.synchronize();

  expect(jiraReadingCredentials).toEqual([]);
  expect(synchronizer.getLastSynchronization()).toEqual({
    finishedAt: new Date("2026-03-01T09:00:00Z"),
    github: "synchronized",
  });
});

test("a reading that fails is told and changes nothing", async () => {
  const synchronizer = createTestSynchronizer();
  reviewRequestedPullRequestsReading = {
    status: "found",
    pullRequests: [EXPORT_ROUTE_PULL_REQUEST],
  };
  assignedIssuesReading = {
    status: "found",
    issues: [{ key: "APP-9", summary: "Export the invoices" }],
  };
  await synchronizer.synchronize();

  ghTokenReading = { status: "signedOut" };
  assignedIssuesReading = { status: "unreachable" };
  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({
    github: "signedOut",
    jira: "unreachable",
  });
  expect(githubReadingTokens).toEqual(["gho_token"]);
  expect(listTaskSuggestions(database)).toHaveLength(2);
});

test("the suggestions of GitHub stay when the search of the pull requests to review fails", async () => {
  const synchronizer = createTestSynchronizer();
  reviewRequestedPullRequestsReading = {
    status: "found",
    pullRequests: [EXPORT_ROUTE_PULL_REQUEST],
  };
  await synchronizer.synchronize();

  reviewRequestedPullRequestsReading = { status: "refused" };
  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({ github: "refused" });
  expect(listTaskSuggestions(database)).toHaveLength(1);
});

test("Jira is not read without a connection or without its API token", async () => {
  const synchronizer = createTestSynchronizer();

  apiToken = undefined;
  await synchronizer.synchronize();
  expect(synchronizer.getLastSynchronization()).toMatchObject({ jira: "apiTokenMissing" });

  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira"] });
  const synchronizerWithoutConnection = createTestSynchronizer();
  await synchronizerWithoutConnection.synchronize();
  expect(synchronizerWithoutConnection.getLastSynchronization()).toMatchObject({
    jira: "notConnected",
  });
  expect(jiraReadingCredentials).toEqual([]);
});

test("a read that fails unexpectedly is logged and stops neither the other one nor the other integration", async () => {
  const taskId = createTaskWaitingForPullRequests([87]);
  pullRequestActivitiesReading = { status: "found", linkReadings: [createApprovalReading(87)] };
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  const failure = new Error("GitHub answered with status 502");
  const synchronizer = createSynchronizer(database, [
    createSynchronizedGithub({
      readGhToken: async () => ghTokenReading,
      readPullRequestActivities: async () => pullRequestActivitiesReading,
      readReviewRequestedPullRequests: async () => {
        throw failure;
      },
    }),
    createSynchronizedJira({
      readApiToken: async () => apiToken,
      readAssignedIssues: async () => assignedIssuesReading,
      readIssueActivities: async () => issueActivitiesReading,
    }),
  ]);

  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({
    github: "failed",
    jira: "synchronized",
  });
  expect(logError).toHaveBeenCalledWith("The synchronization with github failed", failure);
  expect(getTask(database, { taskId }).waitingFor).toMatchObject({
    links: [{ events: [{ kind: "review" }] }],
  });
});

test("the synchronizations asked for while one runs share another one that follows it", async () => {
  const synchronizer = createTestSynchronizer();

  const runningSynchronization = synchronizer.synchronize();
  const nextSynchronizations = [synchronizer.synchronize(), synchronizer.synchronize()];

  await runningSynchronization;
  expect(githubReadingTokens).toHaveLength(1);
  await Promise.all(nextSynchronizations);
  expect(githubReadingTokens).toHaveLength(2);
});

test("a synchronization asked for once the ones before it have finished reads again", async () => {
  const synchronizer = createTestSynchronizer();
  await Promise.all([synchronizer.synchronize(), synchronizer.synchronize()]);

  await synchronizer.synchronize();

  expect(githubReadingTokens).toHaveLength(3);
});

test("an integration enabled while a synchronization runs is read by the one asked for then", async () => {
  updateSettings(database, { enabledIntegrations: ["github"] });
  const synchronizer = createTestSynchronizer();

  const runningSynchronization = synchronizer.synchronize();
  updateSettings(database, { enabledIntegrations: ["github", "jira"] });
  const nextSynchronization = synchronizer.synchronize();

  await runningSynchronization;
  expect(synchronizer.getLastSynchronization()).not.toHaveProperty("jira");
  await nextSynchronization;
  expect(synchronizer.getLastSynchronization()).toMatchObject({ jira: "synchronized" });
});

test("a synchronization that fails does not fail the one asked for while it runs", async () => {
  database.insert(settings).values({ key: "unknownSetting", value: true }).run();
  const synchronizer = createTestSynchronizer();

  const failedSynchronization = synchronizer.synchronize();
  database.delete(settings).where(eq(settings.key, "unknownSetting")).run();
  const nextSynchronization = synchronizer.synchronize();

  await expect(failedSynchronization).rejects.toThrow();
  await nextSynchronization;
  expect(synchronizer.getLastSynchronization()).toMatchObject({
    github: "synchronized",
    jira: "synchronized",
  });
});
