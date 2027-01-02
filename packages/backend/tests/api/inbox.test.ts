import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { updateSettings } from "../../src/actions/settings.ts";
import { replaceTaskSuggestions } from "../../src/actions/task-suggestions.ts";
import { createInboxRoutes } from "../../src/api/inbox-routes.ts";
import type { Database } from "../../src/database/client.ts";
import { createSynchronizedGithub } from "../../src/integrations/github/synchronized-integration.ts";
import { createSynchronizedJira } from "../../src/integrations/jira/synchronized-integration.ts";
import { createSynchronizer } from "../../src/synchronization/synchronizer.ts";
import { openTestDatabase } from "../test-database.ts";

const ISSUE_URL = "https://acme.atlassian.net/browse/APP-9";

let database: Database;
let routes: ReturnType<typeof createInboxRoutes>;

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

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2026-03-01T09:00:00Z");
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["github", "jira"] });
  routes = createInboxRoutes(
    database,
    createSynchronizer(database, [
      createSynchronizedGithub({
        readGhToken: async () => ({ status: "found", token: "gho_token" }),
        readPullRequestActivities: async () => ({ status: "found", linkReadings: [] }),
        readReviewRequestedPullRequests: async () => ({ status: "found", pullRequests: [] }),
      }),
      createSynchronizedJira({
        readApiToken: async () => undefined,
        readAssignedIssues: async () => ({ status: "found", issues: [] }),
        readIssueActivities: async () => ({ status: "found", linkReadings: [] }),
      }),
    ]),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

test("GET /inbox returns nothing to handle and no synchronization before the first one", async () => {
  expect(await getInbox()).toEqual({
    taskSuggestions: [],
    synchronization: null,
  });
});

test("GET /inbox returns the task suggestions", async () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [{ url: ISSUE_URL, title: "Export the invoices" }],
  });

  expect(await getInbox()).toMatchObject({
    taskSuggestions: [{ url: ISSUE_URL, integrationId: "jira", title: "Export the invoices" }],
  });
});

test("POST /inbox/synchronization synchronizes and GET /inbox tells what came of it", async () => {
  const response = await routes.request("/inbox/synchronization", { method: "POST" });

  expect(response.status).toBe(204);
  expect((await getInbox()).synchronization).toEqual({
    finishedAt: "2026-03-01T09:00:00.000Z",
    github: "synchronized",
    jira: "notConnected",
  });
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
