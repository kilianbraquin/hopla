import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { getJiraConnection, updateJiraConnection } from "../actions/jira-connection.ts";
import { recordLinkObservationsOfPage } from "../actions/link-observations.ts";
import type { Database } from "../database/client.ts";
import { readApiToken, writeApiToken } from "../integrations/jira/api-token.ts";
import {
  checkConnection,
  findAcceptedCredentials,
  isSiteOfConnection,
} from "../integrations/jira/connection.ts";
import { readIssue } from "../integrations/jira/issues.ts";
import { jiraCredentialsSchema } from "../integrations/jira/requests.ts";
import { requireEnabledIntegration } from "./enabled-integration.ts";

const JIRA_ISSUE_KEY = /^[A-Za-z][A-Za-z0-9_]*-\d+$/;

type JiraAccess = {
  checkConnection: typeof checkConnection;
  findAcceptedCredentials: typeof findAcceptedCredentials;
  readIssue: typeof readIssue;
  readApiToken: typeof readApiToken;
  writeApiToken: typeof writeApiToken;
};

export function createJiraRoutes(
  database: Database,
  jira: JiraAccess = {
    checkConnection,
    findAcceptedCredentials,
    readIssue,
    readApiToken,
    writeApiToken,
  },
) {
  return new Hono()
    .use("/integrations/jira/*", requireEnabledIntegration(database, "jira"))
    .get("/integrations/jira/connection", async (context) => {
      const connection = getJiraConnection(database);
      if (connection === undefined) {
        return context.json(null, 200);
      }
      const { site, email } = connection;
      // The token is left out: the client only writes it.
      const apiToken = await jira.readApiToken(connection);
      if (apiToken === undefined) {
        return context.json({ site, email, status: "apiTokenMissing" as const }, 200);
      }
      const status = await jira.checkConnection({ ...connection, apiToken });
      return context.json({ site, email, status }, 200);
    })
    .put(
      "/integrations/jira/connection",
      zValidator("json", jiraCredentialsSchema.omit({ cloudId: true })),
      async (context) => {
        const acceptance = await jira.findAcceptedCredentials(context.req.valid("json"));
        if (acceptance.status !== "connected") {
          return context.json({ status: acceptance.status }, 422);
        }
        // The token is written first: a connection is not stored without its token.
        await jira.writeApiToken(acceptance.credentials);
        const { site, email, cloudId } = acceptance.credentials;
        updateJiraConnection(database, { site, email, cloudId });
        return context.body(null, 204);
      },
    )
    .get(
      "/integrations/jira/issues/:key",
      zValidator("param", z.object({ key: z.string().regex(JIRA_ISSUE_KEY) })),
      zValidator("query", z.object({ site: z.hostname() })),
      async (context) => {
        const { key } = context.req.valid("param");
        const { site } = context.req.valid("query");
        const connection = getJiraConnection(database);
        // An issue of another site has a key that may name a different issue on the site of
        // the connection.
        if (connection === undefined || !isSiteOfConnection(site, connection)) {
          return context.json({ error: `Jira is not connected to ${site}` }, 404);
        }
        const apiToken = await jira.readApiToken(connection);
        if (apiToken === undefined) {
          return context.json({ status: "apiTokenMissing" as const }, 502);
        }
        const reading = await jira.readIssue({ ...connection, apiToken }, key);
        if (reading.status === "found") {
          recordLinkObservationsOfPage(database, {
            url: `https://${site}/browse/${key}`,
            status: { service: "jira", ...reading.issue.status },
          });
          return context.json(reading.issue, 200);
        }
        if (reading.status === "notFound") {
          return context.json(
            { error: `Jira has no issue ${key} that the connection can see` },
            404,
          );
        }
        return context.json({ status: reading.status }, 502);
      },
    );
}
