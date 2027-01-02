import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { integrationConnections } from "../database/schema.ts";
import type { IntegrationId } from "./settings.ts";

const JIRA: IntegrationId = "jira";

// Atlassian does not tell the format of a cloud id, which is written in an address.
export const jiraCloudIdSchema = z.string().regex(/^[A-Za-z0-9-]+$/);

export const jiraConnectionSchema = z.strictObject({
  site: z.hostname(),
  email: z.email(),
  // Held by a connection whose token has scopes, which Jira only takes through the Atlassian API.
  cloudId: jiraCloudIdSchema.optional(),
});

export type JiraConnection = z.infer<typeof jiraConnectionSchema>;

// The key of an issue may name a different issue on another site. A site keeps the case it was typed
// in, which names its token in the keychain, and the host of a link is always in lower case.
export function isSiteOfJiraConnection(host: string, { site }: JiraConnection): boolean {
  return host === site.toLowerCase();
}

export function getJiraConnection(database: Database | Transaction): JiraConnection | undefined {
  const storedConnection = database
    .select()
    .from(integrationConnections)
    .where(eq(integrationConnections.integrationId, JIRA))
    .get();
  return storedConnection === undefined
    ? undefined
    : jiraConnectionSchema.parse(storedConnection.value);
}

export function isJiraConnectedToSiteOf(transaction: Transaction, url: string): boolean {
  const connection = getJiraConnection(transaction);
  return connection !== undefined && isSiteOfJiraConnection(new URL(url).hostname, connection);
}

export function updateJiraConnection(
  database: Database,
  input: z.input<typeof jiraConnectionSchema>,
): void {
  const connection = jiraConnectionSchema.parse(input);

  database
    .insert(integrationConnections)
    .values({ integrationId: JIRA, value: connection })
    .onConflictDoUpdate({
      target: integrationConnections.integrationId,
      set: { value: connection },
    })
    .run();
}
