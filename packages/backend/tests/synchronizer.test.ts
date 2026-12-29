import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { updateJiraConnection } from "../src/actions/jira-connection.ts";
import { listSignaledTasks } from "../src/actions/link-observations.ts";
import { updateSettings } from "../src/actions/settings.ts";
import { listTaskSuggestions } from "../src/actions/task-suggestions.ts";
import { createTask, updateTask } from "../src/actions/tasks.ts";
import type { Database } from "../src/database/client.ts";
import { linkObservations, settings } from "../src/database/schema.ts";
import type { GithubPullRequestObservationsReading } from "../src/integrations/github/pull-request-observations.ts";
import type {
  GithubPullRequest,
  GithubPullRequestReference,
} from "../src/integrations/github/pull-requests.ts";
import type { GithubReviewRequestedPullRequestsReading } from "../src/integrations/github/review-requested-pull-requests.ts";
import type { GhTokenReading } from "../src/integrations/github/token.ts";
import type { JiraIssueObservationsReading } from "../src/integrations/jira/issue-observations.ts";
import type { IssueStatus, JiraAssignedIssuesReading } from "../src/integrations/jira/issues.ts";
import { createSynchronizedGithub } from "../src/integrations/github/synchronized-integration.ts";
import type { JiraCredentials } from "../src/integrations/jira/requests.ts";
import { createSynchronizedJira } from "../src/integrations/jira/synchronized-integration.ts";
import { createSynchronizer } from "../src/synchronization/synchronizer.ts";
import { openTestDatabase } from "./test-database.ts";

const ACTOR_ID = "agent-00000001";
const PULL_REQUEST_URL = "https://github.com/acme/web/pull/12";
const EXPORT_ROUTE_PULL_REQUEST = {
  url: "https://github.com/acme/api/pull/87",
  title: "Add the export route",
};
const ISSUE_URL = "https://acme.atlassian.net/browse/APP-7";
const OTHER_SITE_ISSUE_URL = "https://other.atlassian.net/browse/APP-7";

let database: Database;
let taskId: number;
let apiToken: string | undefined;
let ghTokenReading: GhTokenReading;
let ghTokenReadingCount: number;
let githubReadingTokens: string[];
let pullRequestObservationsReading: GithubPullRequestObservationsReading;
let reviewRequestedPullRequestsReading: GithubReviewRequestedPullRequestsReading;
let issueObservationsReading: JiraIssueObservationsReading;
let assignedIssuesReading: JiraAssignedIssuesReading;
let readPullRequestReferences: GithubPullRequestReference[][];
let readIssueKeys: string[][];
let issueReadingCredentials: JiraCredentials[];

function createTestSynchronizer() {
  return createSynchronizer(database, [
    createSynchronizedGithub({
      readGhToken: async () => {
        ghTokenReadingCount += 1;
        return ghTokenReading;
      },
      readPullRequestObservations: async (token, references) => {
        githubReadingTokens.push(token);
        readPullRequestReferences.push(references);
        return pullRequestObservationsReading;
      },
      readReviewRequestedPullRequests: async (token) => {
        githubReadingTokens.push(token);
        return reviewRequestedPullRequestsReading;
      },
    }),
    createSynchronizedJira({
      readApiToken: async () => apiToken,
      readIssueObservations: async (credentials, keys) => {
        issueReadingCredentials.push(credentials);
        readIssueKeys.push(keys);
        return issueObservationsReading;
      },
      readAssignedIssues: async () => assignedIssuesReading,
    }),
  ]);
}

function observedIssue(
  key: string,
  status: IssueStatus,
  latestUnansweredCommentAt: string | null = null,
) {
  return { key, status, latestUnansweredCommentAt };
}

function observedPullRequest(
  status: GithubPullRequest["status"],
  checksState: GithubPullRequest["checksState"],
): GithubPullRequestObservationsReading {
  return {
    status: "found",
    pullRequestObservations: [{ status, latestUnansweredCommentAt: null, checksState }],
  };
}

function signaledStatuses() {
  return listSignaledTasks(database).flatMap((task) =>
    task.signals.map((signal) => ({ url: signal.url, value: signal.value })),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-03-01T09:00:00Z");
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira", "github"] });
  updateJiraConnection(database, { site: "acme.atlassian.net", email: "ada@acme.test" });
  taskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Ship the feature",
    links: [PULL_REQUEST_URL, ISSUE_URL, OTHER_SITE_ISSUE_URL, "https://www.figma.com/design/a/b"],
  });
  apiToken = "secret-token";
  ghTokenReading = { status: "found", token: "gho_token" };
  ghTokenReadingCount = 0;
  githubReadingTokens = [];
  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      { status: "reviewNeeded", latestUnansweredCommentAt: null, checksState: "none" },
    ],
  };
  issueObservationsReading = {
    status: "found",
    issueObservations: [observedIssue("APP-7", { name: "In review", category: "indeterminate" })],
  };
  reviewRequestedPullRequestsReading = { status: "found", pullRequests: [] };
  assignedIssuesReading = { status: "found", issues: [] };
  readPullRequestReferences = [];
  readIssueKeys = [];
  issueReadingCredentials = [];
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("a synchronization reads the pull requests and the issues of the connected site among the links of the active tasks", async () => {
  createTask(database, {
    actorId: ACTOR_ID,
    title: "Shipped last month",
    status: "DONE",
    links: ["https://github.com/acme/web/pull/3", "https://acme.atlassian.net/browse/APP-2"],
  });

  await createTestSynchronizer().synchronize();

  expect(readPullRequestReferences).toEqual([[{ owner: "acme", repository: "web", number: 12 }]]);
  expect(readIssueKeys).toEqual([["APP-7"]]);
});

test("a synchronization reads GitHub with one token of gh", async () => {
  await createTestSynchronizer().synchronize();

  expect(ghTokenReadingCount).toBe(1);
  expect(githubReadingTokens).toEqual(["gho_token", "gho_token"]);
});

test("a synchronization reads Jira with the cloud id of its connection", async () => {
  const connection = {
    site: "acme.atlassian.net",
    email: "ada@acme.test",
    cloudId: "0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b",
  };
  updateJiraConnection(database, connection);

  await createTestSynchronizer().synchronize();

  expect(issueReadingCredentials).toEqual([{ ...connection, apiToken: "secret-token" }]);
});

test("a status that changed between two synchronizations signals its task", async () => {
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();
  expect(signaledStatuses()).toEqual([]);

  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      { status: "approved", latestUnansweredCommentAt: null, checksState: "none" },
    ],
  };
  issueObservationsReading = {
    status: "found",
    issueObservations: [observedIssue("APP-7", { name: "Done", category: "done" })],
  };
  await synchronizer.synchronize();

  expect(signaledStatuses()).toEqual([
    { url: PULL_REQUEST_URL, value: { service: "github", status: "approved" } },
    { url: ISSUE_URL, value: { service: "jira", name: "Done", category: "done" } },
  ]);
});

test("a pull request or an issue that cannot be seen keeps the status it had", async () => {
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();
  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      { status: "approved", latestUnansweredCommentAt: null, checksState: "none" },
    ],
  };
  await synchronizer.synchronize();

  pullRequestObservationsReading = { status: "found", pullRequestObservations: [null] };
  issueObservationsReading = { status: "found", issueObservations: [] };
  await synchronizer.synchronize();

  expect(signaledStatuses()).toEqual([
    { url: PULL_REQUEST_URL, value: { service: "github", status: "approved" } },
  ]);
});

test("the issues assigned to the account become the suggestions of Jira", async () => {
  assignedIssuesReading = {
    status: "found",
    issues: [
      { key: "APP-7", summary: "Ship the feature" },
      { key: "APP-9", summary: "Export the invoices" },
    ],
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
    pullRequests: [{ url: PULL_REQUEST_URL, title: "Ship the feature" }, EXPORT_ROUTE_PULL_REQUEST],
  };

  await createTestSynchronizer().synchronize();

  expect(listTaskSuggestions(database)).toEqual([
    { ...EXPORT_ROUTE_PULL_REQUEST, integrationId: "github", seen: false },
  ]);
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

  expect(readIssueKeys).toEqual([]);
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
  issueObservationsReading = {
    status: "found",
    issueObservations: [observedIssue("APP-7", { name: "Done", category: "done" })],
  };
  assignedIssuesReading = { status: "unreachable" };
  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({
    github: "signedOut",
    jira: "unreachable",
  });
  expect(readPullRequestReferences).toHaveLength(1);
  expect(signaledStatuses()).toEqual([]);
  expect(listTaskSuggestions(database)).toHaveLength(2);
});

test("GitHub records nothing when the search of the pull requests to review fails", async () => {
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();

  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      { status: "approved", latestUnansweredCommentAt: null, checksState: "none" },
    ],
  };
  reviewRequestedPullRequestsReading = { status: "refused" };
  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({ github: "refused" });
  expect(signaledStatuses()).toEqual([]);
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
  expect(readIssueKeys).toEqual([]);
});

test("an integration that fails unexpectedly is logged and does not stop the other one", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  const failure = new Error("GitHub answered with status 502");
  const synchronizer = createSynchronizer(database, [
    createSynchronizedGithub({
      readGhToken: async () => ghTokenReading,
      readPullRequestObservations: async () => {
        throw failure;
      },
      readReviewRequestedPullRequests: async () => reviewRequestedPullRequestsReading,
    }),
    createSynchronizedJira({
      readApiToken: async () => apiToken,
      readIssueObservations: async () => issueObservationsReading,
      readAssignedIssues: async () => assignedIssuesReading,
    }),
  ]);

  await synchronizer.synchronize();

  expect(synchronizer.getLastSynchronization()).toMatchObject({
    github: "failed",
    jira: "synchronized",
  });
  expect(logError).toHaveBeenCalledWith("The synchronization with github failed", failure);
});

test("the synchronizations asked for while one runs share another one that follows it", async () => {
  const synchronizer = createTestSynchronizer();

  const runningSynchronization = synchronizer.synchronize();
  const nextSynchronizations = [synchronizer.synchronize(), synchronizer.synchronize()];

  await runningSynchronization;
  expect(readPullRequestReferences).toHaveLength(1);
  await Promise.all(nextSynchronizations);
  expect(readPullRequestReferences).toHaveLength(2);
});

test("a synchronization asked for once the ones before it have finished reads again", async () => {
  const synchronizer = createTestSynchronizer();
  await Promise.all([synchronizer.synchronize(), synchronizer.synchronize()]);

  await synchronizer.synchronize();

  expect(readPullRequestReferences).toHaveLength(3);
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

test("the links of a task reopened while a synchronization runs are read by the one asked for then", async () => {
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });
  const synchronizer = createTestSynchronizer();

  const runningSynchronization = synchronizer.synchronize();
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "NEXT" });
  await Promise.all([runningSynchronization, synchronizer.synchronize()]);

  expect(readIssueKeys).toEqual([[], ["APP-7"]]);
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

test("two tasks with a link to the same issue are each signaled, and the issue is read once", async () => {
  const otherTaskId = createTask(database, {
    actorId: ACTOR_ID,
    title: "Document the feature",
    links: [ISSUE_URL],
  });
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();

  issueObservationsReading = {
    status: "found",
    issueObservations: [observedIssue("APP-7", { name: "Done", category: "done" })],
  };
  await synchronizer.synchronize();

  expect(readIssueKeys).toEqual([["APP-7"], ["APP-7"]]);
  const signaledTasks = listSignaledTasks(database);
  expect(signaledTasks).toHaveLength(2);
  expect(signaledTasks.map((task) => task.id)).toContain(otherTaskId);
});

test("an issue whose link names its key in lower case is read and signaled", async () => {
  const lowerCaseIssueUrl = "https://acme.atlassian.net/browse/app-9";
  createTask(database, { actorId: ACTOR_ID, title: "Fix the export", links: [lowerCaseIssueUrl] });
  issueObservationsReading = {
    status: "found",
    issueObservations: [observedIssue("APP-9", { name: "To do", category: "new" })],
  };
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();

  issueObservationsReading = {
    status: "found",
    issueObservations: [observedIssue("APP-9", { name: "Done", category: "done" })],
  };
  await synchronizer.synchronize();

  expect(readIssueKeys[0]).toEqual(["APP-7", "APP-9"]);
  expect(signaledStatuses()).toEqual([
    { url: lowerCaseIssueUrl, value: { service: "jira", name: "Done", category: "done" } },
  ]);
});

test("the issues of a site typed in upper case are read", async () => {
  updateJiraConnection(database, { site: "Acme.Atlassian.net", email: "ada@acme.test" });

  await createTestSynchronizer().synchronize();

  expect(readIssueKeys).toEqual([["APP-7"]]);
});

test("a status that changed while its task was archived signals the task once it is reopened", async () => {
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();
  updateTask(database, { actorId: ACTOR_ID, taskId, status: "DONE" });

  pullRequestObservationsReading = { status: "found", pullRequestObservations: [] };
  issueObservationsReading = { status: "found", issueObservations: [] };
  vi.setSystemTime("2026-03-05T09:00:00Z");
  await synchronizer.synchronize();
  expect(readPullRequestReferences.at(-1)).toEqual([]);
  expect(signaledStatuses()).toEqual([]);

  updateTask(database, { actorId: ACTOR_ID, taskId, status: "IN_PROGRESS" });
  expect(signaledStatuses()).toEqual([]);
  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      { status: "merged", latestUnansweredCommentAt: null, checksState: "none" },
    ],
  };
  vi.setSystemTime("2026-03-09T09:00:00Z");
  await synchronizer.synchronize();

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    {
      url: PULL_REQUEST_URL,
      value: { service: "github", status: "merged" },
      seenValue: { service: "github", status: "reviewNeeded" },
      changedAt: new Date("2026-03-09T09:00:00Z"),
    },
  ]);
});

test("a comment written between two synchronizations signals its task", async () => {
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();

  pullRequestObservationsReading = {
    status: "found",
    pullRequestObservations: [
      {
        status: "reviewNeeded",
        latestUnansweredCommentAt: "2026-03-01T09:30:00.000Z",
        checksState: "none",
      },
    ],
  };
  vi.setSystemTime("2026-03-01T10:00:00Z");
  await synchronizer.synchronize();

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    {
      url: PULL_REQUEST_URL,
      kind: "comments",
      value: { service: "github", latestUnansweredCommentAt: "2026-03-01T09:30:00.000Z" },
      seenValue: { service: "github", latestUnansweredCommentAt: null },
    },
  ]);
});

test("checks that fail between two synchronizations signal their task", async () => {
  pullRequestObservationsReading = observedPullRequest("reviewNeeded", "passing");
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();

  pullRequestObservationsReading = observedPullRequest("reviewNeeded", "failing");
  await synchronizer.synchronize();

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    {
      url: PULL_REQUEST_URL,
      kind: "checks",
      value: { service: "github", state: "failing" },
      seenValue: { service: "github", state: "passing" },
    },
  ]);
});

test("a synchronization records running checks", async () => {
  function storedChecks() {
    return database
      .select({ value: linkObservations.value })
      .from(linkObservations)
      .where(eq(linkObservations.kind, "checks"))
      .all();
  }
  const synchronizer = createTestSynchronizer();
  pullRequestObservationsReading = observedPullRequest("reviewNeeded", "failing");
  await synchronizer.synchronize();
  pullRequestObservationsReading = observedPullRequest("reviewNeeded", "running");
  await synchronizer.synchronize();

  expect(storedChecks()).toEqual([{ value: { service: "github", state: "running" } }]);
});

test("failing checks fixed and merged between two synchronizations no longer signal their task", async () => {
  const synchronizer = createTestSynchronizer();
  pullRequestObservationsReading = observedPullRequest("reviewNeeded", "passing");
  await synchronizer.synchronize();
  pullRequestObservationsReading = observedPullRequest("reviewNeeded", "failing");
  await synchronizer.synchronize();
  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: { service: "github", state: "failing" } },
  ]);

  pullRequestObservationsReading = observedPullRequest("merged", "passing");
  await synchronizer.synchronize();

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "status", value: { service: "github", status: "merged" } },
  ]);
});

test("checks that finish once their pull request is merged signal their task", async () => {
  const synchronizer = createTestSynchronizer();
  pullRequestObservationsReading = observedPullRequest("merged", "passing");
  await synchronizer.synchronize();
  pullRequestObservationsReading = observedPullRequest("merged", "running");
  await synchronizer.synchronize();
  expect(listSignaledTasks(database)).toEqual([]);

  pullRequestObservationsReading = observedPullRequest("merged", "failing");
  await synchronizer.synchronize();

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    { kind: "checks", value: { service: "github", state: "failing" } },
  ]);
});

test("a comment written on an issue between two synchronizations signals its task", async () => {
  const synchronizer = createTestSynchronizer();
  await synchronizer.synchronize();

  issueObservationsReading = {
    status: "found",
    issueObservations: [
      observedIssue(
        "APP-7",
        { name: "In review", category: "indeterminate" },
        "2026-03-01T09:30:00.000Z",
      ),
    ],
  };
  await synchronizer.synchronize();

  expect(listSignaledTasks(database)[0]?.signals).toMatchObject([
    {
      url: ISSUE_URL,
      kind: "comments",
      value: { service: "jira", latestUnansweredCommentAt: "2026-03-01T09:30:00.000Z" },
      seenValue: { service: "jira", latestUnansweredCommentAt: null },
    },
  ]);
});
