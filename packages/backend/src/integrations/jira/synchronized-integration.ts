import { jiraConnectionSchema } from "../../actions/jira-connection.ts";
import { findJiraIssueKey } from "../../links/addresses.ts";
import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readApiToken } from "./api-token.ts";
import { isSiteOfConnection } from "./connection.ts";
import { readIssueActivities } from "./issue-activity.ts";
import { readAssignedIssues } from "./issues.ts";

type JiraSynchronizationReads = {
  readApiToken: typeof readApiToken;
  readAssignedIssues: typeof readAssignedIssues;
  readIssueActivities: typeof readIssueActivities;
};

export function createSynchronizedJira(
  reads: JiraSynchronizationReads = {
    readApiToken,
    readAssignedIssues,
    readIssueActivities,
  },
): SynchronizedIntegration<"jira", "notConnected" | "apiTokenMissing" | "refused" | "unreachable"> {
  return {
    integrationId: "jira",
    async connect(storedConnection) {
      const connection = jiraConnectionSchema.optional().parse(storedConnection);
      if (connection === undefined) {
        return { status: "notConnected" };
      }
      const apiToken = await reads.readApiToken(connection);
      if (apiToken === undefined) {
        return { status: "apiTokenMissing" };
      }
      const credentials = { ...connection, apiToken };
      return {
        status: "connected",
        async readTaskSuggestions() {
          const issuesReading = await reads.readAssignedIssues(credentials);
          if (issuesReading.status !== "found") {
            return issuesReading;
          }
          return {
            status: "found",
            taskSuggestions: issuesReading.issues.map(({ key, summary }) => ({
              url: `https://${connection.site}/browse/${key}`,
              title: summary,
            })),
          };
        },
        async readLinkActivity(followedLinks) {
          const followedIssues = followedLinks.flatMap(({ linkId, followedSince, url }) => {
            const key = findJiraIssueKey(url);
            return key !== null && isSiteOfConnection(new URL(url).hostname, connection)
              ? [{ linkId, followedSince, key }]
              : [];
          });
          return reads.readIssueActivities(credentials, followedIssues);
        },
      };
    },
  };
}
