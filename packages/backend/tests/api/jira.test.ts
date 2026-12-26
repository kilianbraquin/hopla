import { beforeEach, expect, test } from "vitest";
import {
  getJiraConnection,
  type JiraConnection,
  updateJiraConnection,
} from "../../src/actions/jira-connection.ts";
import { updateSettings } from "../../src/actions/settings.ts";
import { getTask } from "../../src/actions/task-queries.ts";
import { createTask } from "../../src/actions/tasks.ts";
import { createJiraRoutes } from "../../src/api/jira-routes.ts";
import type { Database } from "../../src/database/client.ts";
import type { JiraConnectionStatus } from "../../src/integrations/jira/connection.ts";
import type { JiraIssue, JiraIssueReading } from "../../src/integrations/jira/issues.ts";
import type { JiraCredentials } from "../../src/integrations/jira/requests.ts";
import { openTestDatabase } from "../test-database.ts";

const JIRA_CONNECTION: JiraConnection = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
};
const JIRA_CREDENTIALS: JiraCredentials = { ...JIRA_CONNECTION, apiToken: "stored-token" };
const CLOUD_ID = "0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b";
const JIRA_ISSUE_URL = "https://acme.atlassian.net/browse/ACME-12";

let database: Database;
let jiraConnectionStatus: JiraConnectionStatus;
let acceptedCloudId: string | undefined;
let checkedJiraCredentials: JiraCredentials[];
let jiraIssueReading: JiraIssueReading;
let readJiraIssues: { credentials: JiraCredentials; key: string }[];
let keychainApiTokens: Map<string, string>;
let keychainFailure: Error | undefined;

const JIRA_ISSUE: JiraIssue = {
  type: "Story",
  summary: "Track the watched episodes of a series",
  status: { name: "In Review", category: "indeterminate" },
  priority: "High",
};

function createRoutes() {
  return createJiraRoutes(database, {
    checkConnection: async (credentials) => {
      checkedJiraCredentials.push(credentials);
      return jiraConnectionStatus;
    },
    findAcceptedCredentials: async (credentials) => {
      checkedJiraCredentials.push(credentials);
      return jiraConnectionStatus === "connected"
        ? { status: "connected", credentials: { ...credentials, cloudId: acceptedCloudId } }
        : { status: jiraConnectionStatus };
    },
    readIssue: async (credentials, key) => {
      readJiraIssues.push({ credentials, key });
      return jiraIssueReading;
    },
    readApiToken: async (connection) => keychainApiTokens.get(keychainKeyOf(connection)),
    writeApiToken: async ({ apiToken, ...connection }) => {
      if (keychainFailure !== undefined) {
        throw keychainFailure;
      }
      keychainApiTokens.set(keychainKeyOf(connection), apiToken);
    },
  });
}

function keychainKeyOf({ site, email }: JiraConnection): string {
  return `${email} on ${site}`;
}

function storeJiraCredentials({ apiToken, ...connection }: JiraCredentials): void {
  updateJiraConnection(database, connection);
  keychainApiTokens.set(keychainKeyOf(connection), apiToken);
}

async function getJiraIssueResponse(key: string, site: string): Promise<Response> {
  return createRoutes().request(
    `/integrations/jira/issues/${key}?${new URLSearchParams({ site }).toString()}`,
  );
}

async function getJiraConnectionResponse(): Promise<Response> {
  return createRoutes().request("/integrations/jira/connection");
}

async function putJiraConnection(body: unknown): Promise<Response> {
  return createRoutes().request("/integrations/jira/connection", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function createTaskWithJiraIssue(): number {
  return createTask(database, {
    actorId: "agent-00000001",
    title: "Track the watched episodes",
    links: [JIRA_ISSUE_URL],
  });
}

beforeEach(() => {
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira"] });
  jiraConnectionStatus = "connected";
  acceptedCloudId = undefined;
  checkedJiraCredentials = [];
  jiraIssueReading = { status: "found", issue: JIRA_ISSUE };
  readJiraIssues = [];
  keychainApiTokens = new Map();
  keychainFailure = undefined;
});

test("GET /integrations/jira/connection returns nothing until Jira is connected", async () => {
  const response = await getJiraConnectionResponse();

  expect(response.status).toBe(200);
  expect(await response.json()).toBeNull();
  expect(checkedJiraCredentials).toEqual([]);
});

test("GET /integrations/jira/connection returns the connection and its status, without its token", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);
  jiraConnectionStatus = "refused";

  const response = await getJiraConnectionResponse();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    site: "acme.atlassian.net",
    email: "ada@acme.test",
    status: "refused",
  });
  expect(checkedJiraCredentials).toEqual([JIRA_CREDENTIALS]);
});

test("GET /integrations/jira/connection checks a connection that holds a cloud id with it, and leaves it out", async () => {
  storeJiraCredentials({ ...JIRA_CREDENTIALS, cloudId: CLOUD_ID });

  const response = await getJiraConnectionResponse();

  expect(await response.json()).toEqual({
    site: "acme.atlassian.net",
    email: "ada@acme.test",
    status: "connected",
  });
  expect(checkedJiraCredentials).toEqual([{ ...JIRA_CREDENTIALS, cloudId: CLOUD_ID }]);
});

test("GET /integrations/jira/connection tells a connection whose token the keychain does not hold, without asking Jira", async () => {
  updateJiraConnection(database, JIRA_CONNECTION);

  const response = await getJiraConnectionResponse();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    site: "acme.atlassian.net",
    email: "ada@acme.test",
    status: "apiTokenMissing",
  });
  expect(checkedJiraCredentials).toEqual([]);
});

test("GET /integrations/jira/connection does not read the token of another connection", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);
  updateJiraConnection(database, { ...JIRA_CONNECTION, site: "other.atlassian.net" });

  const response = await getJiraConnectionResponse();

  expect(await response.json()).toMatchObject({ status: "apiTokenMissing" });
  expect(checkedJiraCredentials).toEqual([]);
});

test("PUT /integrations/jira/connection stores a connection Jira accepts, and its token in the keychain", async () => {
  const response = await putJiraConnection(JIRA_CREDENTIALS);

  expect(response.status).toBe(204);
  expect(getJiraConnection(database)).toEqual(JIRA_CONNECTION);
  expect([...keychainApiTokens]).toEqual([[keychainKeyOf(JIRA_CONNECTION), "stored-token"]]);
});

test("PUT /integrations/jira/connection stores the cloud id of the credentials Jira accepts with one", async () => {
  acceptedCloudId = CLOUD_ID;

  const response = await putJiraConnection(JIRA_CREDENTIALS);

  expect(response.status).toBe(204);
  expect(getJiraConnection(database)).toEqual({ ...JIRA_CONNECTION, cloudId: CLOUD_ID });
  expect([...keychainApiTokens]).toEqual([[keychainKeyOf(JIRA_CONNECTION), "stored-token"]]);
});

test("PUT /integrations/jira/connection stores no connection when the keychain does not take its token", async () => {
  keychainFailure = new Error("The keychain is locked");

  const response = await putJiraConnection(JIRA_CREDENTIALS);

  expect(response.status).toBe(500);
  expect(getJiraConnection(database)).toBeUndefined();
});

test("PUT /integrations/jira/connection refuses a cloud id, which the site alone tells", async () => {
  const response = await putJiraConnection({ ...JIRA_CREDENTIALS, cloudId: CLOUD_ID });

  expect(response.status).toBe(400);
  expect(checkedJiraCredentials).toEqual([]);
});

test.each<JiraConnectionStatus>(["notFound", "refused", "unreachable"])(
  "PUT /integrations/jira/connection stores nothing when the connection is %s",
  async (status) => {
    storeJiraCredentials(JIRA_CREDENTIALS);
    jiraConnectionStatus = status;

    const response = await putJiraConnection({
      ...JIRA_CREDENTIALS,
      site: "other.atlassian.net",
      apiToken: "new-token",
    });

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ status });
    expect(getJiraConnection(database)).toEqual(JIRA_CONNECTION);
    expect([...keychainApiTokens]).toEqual([[keychainKeyOf(JIRA_CONNECTION), "stored-token"]]);
  },
);

test("PUT /integrations/jira/connection refuses a connection without a token, even once one is stored", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);

  const response = await putJiraConnection({ site: "other.atlassian.net", email: "ada@acme.test" });

  expect(response.status).toBe(400);
  expect(checkedJiraCredentials).toEqual([]);
  expect(getJiraConnection(database)).toEqual(JIRA_CONNECTION);
});

test("PUT /integrations/jira/connection refuses a site that is not a host name", async () => {
  const response = await putJiraConnection({
    ...JIRA_CREDENTIALS,
    site: "https://acme.atlassian.net",
  });

  expect(response.status).toBe(400);
  expect(checkedJiraCredentials).toEqual([]);
});

test("the routes of Jira are refused while Jira is disabled", async () => {
  updateSettings(database, { enabledIntegrations: [] });

  const response = await putJiraConnection(JIRA_CREDENTIALS);

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: "The jira integration is disabled" });
  expect(checkedJiraCredentials).toEqual([]);
  expect(getJiraConnection(database)).toBeUndefined();
  expect(keychainApiTokens.size).toBe(0);
});

test("GET /integrations/jira/issues/:key returns the issue that the connection reads", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);

  const response = await getJiraIssueResponse("ACME-12", "acme.atlassian.net");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(JIRA_ISSUE);
  expect(readJiraIssues).toEqual([{ credentials: JIRA_CREDENTIALS, key: "ACME-12" }]);
});

test("GET /integrations/jira/issues/:key reads an issue of a site typed in upper case", async () => {
  const credentials = { ...JIRA_CREDENTIALS, site: "Acme.Atlassian.net" };
  storeJiraCredentials(credentials);

  const response = await getJiraIssueResponse("ACME-12", "acme.atlassian.net");

  expect(response.status).toBe(200);
  expect(readJiraIssues).toEqual([{ credentials, key: "ACME-12" }]);
});

test("GET /integrations/jira/issues/:key observes the status of the issue for its links", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);
  const taskId = createTaskWithJiraIssue();

  await getJiraIssueResponse("acme-12", "acme.atlassian.net");

  expect(getTask(database, { taskId }).linkStatuses).toEqual([
    {
      url: JIRA_ISSUE_URL,
      status: { service: "jira", name: "In Review", category: "indeterminate" },
    },
  ]);
});

test.each(["notFound", "unreachable"] as const)(
  "GET /integrations/jira/issues/:key observes nothing when the reading is %s",
  async (status) => {
    storeJiraCredentials(JIRA_CREDENTIALS);
    const taskId = createTaskWithJiraIssue();
    jiraIssueReading = { status };

    await getJiraIssueResponse("ACME-12", "acme.atlassian.net");

    expect(getTask(database, { taskId }).linkStatuses).toEqual([]);
  },
);

test("GET /integrations/jira/issues/:key answers 502 for a connection whose token the keychain does not hold", async () => {
  updateJiraConnection(database, JIRA_CONNECTION);

  const response = await getJiraIssueResponse("ACME-12", "acme.atlassian.net");

  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({ status: "apiTokenMissing" });
  expect(readJiraIssues).toEqual([]);
});

test("GET /integrations/jira/issues/:key reads nothing until Jira is connected", async () => {
  const response = await getJiraIssueResponse("ACME-12", "acme.atlassian.net");

  expect(response.status).toBe(404);
  expect(readJiraIssues).toEqual([]);
});

test("GET /integrations/jira/issues/:key reads nothing from a site other than the one of the connection", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);

  const response = await getJiraIssueResponse("ACME-12", "other.atlassian.net");

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Jira is not connected to other.atlassian.net" });
  expect(readJiraIssues).toEqual([]);
});

test("GET /integrations/jira/issues/:key answers 404 for an issue Jira does not return", async () => {
  storeJiraCredentials(JIRA_CREDENTIALS);
  jiraIssueReading = { status: "notFound" };

  const response = await getJiraIssueResponse("ACME-404", "acme.atlassian.net");

  expect(response.status).toBe(404);
});

test.each(["refused", "unreachable"] as const)(
  "GET /integrations/jira/issues/:key answers 502 when the connection is %s",
  async (status) => {
    storeJiraCredentials(JIRA_CREDENTIALS);
    jiraIssueReading = { status };

    const response = await getJiraIssueResponse("ACME-12", "acme.atlassian.net");

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ status });
  },
);

test.each([
  { key: "ACME-12", site: "https://acme.atlassian.net" },
  { key: "ACME", site: "acme.atlassian.net" },
  { key: "12-ACME", site: "acme.atlassian.net" },
])(
  "GET /integrations/jira/issues/:key refuses the key $key on the site $site",
  async ({ key, site }) => {
    storeJiraCredentials(JIRA_CREDENTIALS);

    const response = await getJiraIssueResponse(key, site);

    expect(response.status).toBe(400);
    expect(readJiraIssues).toEqual([]);
  },
);
