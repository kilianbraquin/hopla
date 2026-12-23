import { beforeEach, expect, test } from "vitest";
import { updateSettings } from "../../src/actions/settings.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import { createTask } from "../../src/actions/tasks.ts";
import { createGithubRoutes } from "../../src/api/github-routes.ts";
import type { Database } from "../../src/database/client.ts";
import type { GithubConnection } from "../../src/integrations/github/connection.ts";
import type {
  GithubPullRequest,
  GithubPullRequestReading,
  GithubPullRequestReference,
} from "../../src/integrations/github/pull-requests.ts";
import { openTestDatabase } from "../test-database.ts";

const PULL_REQUEST: GithubPullRequest = {
  title: "Add magic link sign-in",
  status: "approved",
  checksState: "passing",
  author: { login: "ada" },
  additions: 120,
  deletions: 34,
};

const PULL_REQUEST_URL = "https://github.com/acme/web/pull/2104";

let database: Database;
let githubConnection: GithubConnection;
let connectionCheckCount: number;
let githubPullRequestReading: GithubPullRequestReading;
let readGithubPullRequests: GithubPullRequestReference[];

function createRoutes() {
  return createGithubRoutes(database, {
    checkConnection: async () => {
      connectionCheckCount += 1;
      return githubConnection;
    },
    readPullRequest: async (reference) => {
      readGithubPullRequests.push(reference);
      return githubPullRequestReading;
    },
  });
}

async function getGithubConnectionResponse(): Promise<Response> {
  return createRoutes().request("/integrations/github/connection");
}

async function getGithubPullRequestResponse(path: string): Promise<Response> {
  return createRoutes().request(`/integrations/github/pull-requests/${path}`);
}

function createTaskWithPullRequest(): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title: "Ship the magic link",
    links: [PULL_REQUEST_URL],
  });
}

beforeEach(() => {
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["github"] });
  githubConnection = { status: "connected", host: "github.com", login: "ada" };
  connectionCheckCount = 0;
  githubPullRequestReading = { status: "found", pullRequest: PULL_REQUEST };
  readGithubPullRequests = [];
});

test("GET /integrations/github/connection returns the account gh is signed in to", async () => {
  const response = await getGithubConnectionResponse();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "connected", host: "github.com", login: "ada" });
});

test.each(["cliMissing", "signedOut", "refused", "unreachable"] as const)(
  "GET /integrations/github/connection tells when the connection is %s",
  async (status) => {
    githubConnection = { status };

    const response = await getGithubConnectionResponse();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status });
  },
);

test("GET /integrations/github/pull-requests/:owner/:repository/:number returns the pull request", async () => {
  const response = await getGithubPullRequestResponse("acme/web/2104");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(PULL_REQUEST);
  expect(readGithubPullRequests).toEqual([{ owner: "acme", repository: "web", number: 2104 }]);
});

test("GET /integrations/github/pull-requests/:owner/:repository/:number observes the status and the checks of the pull request for its links", async () => {
  const taskId = createTaskWithPullRequest();

  await getGithubPullRequestResponse("acme/web/2104");

  expect(getTask(database, { taskId })).toMatchObject({
    linkStatuses: [{ url: PULL_REQUEST_URL, status: { service: "github", status: "approved" } }],
    linkChecks: [{ url: PULL_REQUEST_URL, checks: { service: "github", state: "passing" } }],
  });
});

test("GET /integrations/github/pull-requests/:owner/:repository/:number observes the checks of a merged pull request", async () => {
  const taskId = createTaskWithPullRequest();
  githubPullRequestReading = {
    status: "found",
    pullRequest: { ...PULL_REQUEST, status: "merged" },
  };

  await getGithubPullRequestResponse("acme/web/2104");

  expect(getTask(database, { taskId })).toMatchObject({
    linkStatuses: [{ url: PULL_REQUEST_URL, status: { service: "github", status: "merged" } }],
    linkChecks: [{ url: PULL_REQUEST_URL, checks: { service: "github", state: "passing" } }],
  });
});

test.each(["notFound", "unreachable"] as const)(
  "GET /integrations/github/pull-requests/:owner/:repository/:number observes nothing when the reading is %s",
  async (status) => {
    const taskId = createTaskWithPullRequest();
    githubPullRequestReading = { status };

    await getGithubPullRequestResponse("acme/web/2104");

    expect(getTask(database, { taskId })).toMatchObject({ linkStatuses: [], linkChecks: [] });
  },
);

test("GET /integrations/github/pull-requests/:owner/:repository/:number answers 404 for a pull request GitHub does not show", async () => {
  githubPullRequestReading = { status: "notFound" };

  const response = await getGithubPullRequestResponse("acme/web/2104");

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: "GitHub has no pull request acme/web#2104 that the token of gh can see",
  });
});

test.each(["cliMissing", "signedOut", "refused", "unreachable"] as const)(
  "GET /integrations/github/pull-requests/:owner/:repository/:number answers 502 when the connection is %s",
  async (status) => {
    githubPullRequestReading = { status };

    const response = await getGithubPullRequestResponse("acme/web/2104");

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ status });
  },
);

test.each(["acme/web/0", "acme/web/12abc", "acme/web/1.5", "ac%20me/web/12"])(
  "GET /integrations/github/pull-requests/%s is refused without asking GitHub",
  async (path) => {
    const response = await getGithubPullRequestResponse(path);

    expect(response.status).toBe(400);
    expect(readGithubPullRequests).toEqual([]);
  },
);

test("the routes of GitHub are refused while GitHub is disabled", async () => {
  updateSettings(database, { enabledIntegrations: [] });

  const response = await getGithubConnectionResponse();

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: "The github integration is disabled" });
  expect(connectionCheckCount).toBe(0);
});
