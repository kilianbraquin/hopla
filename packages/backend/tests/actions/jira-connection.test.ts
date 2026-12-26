import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import {
  getJiraConnection,
  type JiraConnection,
  updateJiraConnection,
} from "../../src/actions/jira-connection.ts";
import type { Database } from "../../src/database/client.ts";
import { integrationConnections } from "../../src/database/schema.ts";
import { openTestDatabase } from "../test-database.ts";

const CONNECTION: JiraConnection = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
};

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
});

test("there is no Jira connection until one is stored", () => {
  expect(getJiraConnection(database)).toBeUndefined();
});

test("a stored Jira connection is read back", () => {
  updateJiraConnection(database, CONNECTION);

  expect(getJiraConnection(database)).toEqual(CONNECTION);
});

test("a Jira connection is read back with the cloud id it was stored with", () => {
  const connection = { ...CONNECTION, cloudId: "0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b" };

  updateJiraConnection(database, connection);

  expect(getJiraConnection(database)).toEqual(connection);
});

test("a Jira connection stored twice keeps its last value", () => {
  updateJiraConnection(database, CONNECTION);
  updateJiraConnection(database, { ...CONNECTION, email: "grace@acme.test" });

  expect(getJiraConnection(database)).toEqual({ ...CONNECTION, email: "grace@acme.test" });
  expect(database.select().from(integrationConnections).all()).toHaveLength(1);
});

test("a Jira connection is stored with its site in lower case", () => {
  updateJiraConnection(database, { ...CONNECTION, site: "Acme.Atlassian.net" });

  expect(database.select().from(integrationConnections).get()?.value).toEqual(CONNECTION);
});

test("a Jira connection stored with a site in upper case is read in lower case", () => {
  database
    .insert(integrationConnections)
    .values({ integrationId: "jira", value: { ...CONNECTION, site: "Acme.Atlassian.net" } })
    .run();

  expect(getJiraConnection(database)).toEqual(CONNECTION);
});

test.each([
  { field: "site", value: "https://acme.atlassian.net/" },
  { field: "email", value: "ada" },
])(
  "a Jira connection with an invalid $field is refused and nothing is stored",
  ({ field, value }) => {
    expect(() => updateJiraConnection(database, { ...CONNECTION, [field]: value })).toThrow(
      ZodError,
    );

    expect(getJiraConnection(database)).toBeUndefined();
  },
);
