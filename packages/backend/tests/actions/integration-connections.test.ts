import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import { getIntegrationConnection } from "../../src/actions/integration-connections.ts";
import { updateJiraConnection } from "../../src/actions/jira-connection.ts";
import type { Database } from "../../src/database/client.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
});

test("an integration has no connection until one is stored", () => {
  expect(getIntegrationConnection(database, { integrationId: "jira" })).toBeUndefined();
});

test("the connection of an integration is returned as it was stored, and not for another integration", () => {
  updateJiraConnection(database, { site: "acme.atlassian.net", email: "ada@acme.test" });

  expect(getIntegrationConnection(database, { integrationId: "jira" })).toEqual({
    site: "acme.atlassian.net",
    email: "ada@acme.test",
  });
  expect(getIntegrationConnection(database, { integrationId: "github" })).toBeUndefined();
});

test("the connection of an unknown integration is refused", () => {
  expect(() =>
    // @ts-expect-error an id that names no integration
    getIntegrationConnection(database, { integrationId: "gitlab" }),
  ).toThrow(ZodError);
});
