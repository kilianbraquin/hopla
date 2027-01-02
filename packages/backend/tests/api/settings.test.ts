import { beforeEach, expect, test } from "vitest";
import { updateSettings } from "../../src/actions/settings.ts";
import type { Database } from "../../src/database/client.ts";
import { TEST_HOST } from "../test-app.ts";
import { openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let app: SampleApi["app"];
let get: SampleApi["get"];
let database: Database;

async function patchSettings(body: unknown): Promise<Response> {
  return app.request("/api/settings", {
    method: "PATCH",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  ({ app, get, database } = openApiWithSampleTasks());
});

test("GET /api/settings returns every setting, changed or not", async () => {
  updateSettings(database, { newSessionPrompt: "Resume {task}" });

  const response = await get("/api/settings");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    enabledIntegrations: [],
    enabledTaskSuggestionKinds: {
      jira: ["assignedIssues"],
      github: ["reviewRequestedPullRequests"],
    },
    enabledLinkActivity: {
      jira: ["comments", "contentChanges", "statusChanges"],
      github: ["comments", "commits", "failedChecks"],
    },
    isBotActivityEnabled: { jira: true, github: true },
    newSessionPrompt: "Resume {task}",
    workingDirectoriesByProjectId: {},
    taskDisplays: {
      tasks: { sorting: "status" },
      project: { sorting: "status" },
      tag: { sorting: "status" },
    },
    listedSubtaskStatuses: ["BACKLOG", "NEXT", "WAITING", "IN_PROGRESS"],
  });
});

test("PATCH /api/settings changes the settings it is given", async () => {
  const response = await patchSettings({ newSessionPrompt: "Resume {task}" });

  expect(response.status).toBe(204);
  const settings = await (await get("/api/settings")).json();
  expect(settings.newSessionPrompt).toBe("Resume {task}");
});

test("PATCH /api/settings refuses an unknown setting", async () => {
  const response = await patchSettings({ theme: "light" });

  expect(response.status).toBe(400);
});

test("PATCH /api/settings refuses a value a setting cannot take", async () => {
  const response = await patchSettings({ enabledIntegrations: ["zed"] });

  expect(response.status).toBe(400);
  const settings = await (await get("/api/settings")).json();
  expect(settings.enabledIntegrations).toEqual([]);
});

test("PATCH /api/settings answers 404 for the working directories of a project that does not exist", async () => {
  const response = await patchSettings({
    workingDirectoriesByProjectId: { 9999: ["/repositories/billing"] },
  });

  expect(response.status).toBe(404);
  const settings = await (await get("/api/settings")).json();
  expect(settings.workingDirectoriesByProjectId).toEqual({});
});
