import { jiraConnectionSchema } from "../../actions/jira-connection.ts";
import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readApiToken } from "./api-token.ts";
import { readAssignedIssues } from "./issues.ts";

type JiraSynchronizationReads = {
  readApiToken: typeof readApiToken;
  readAssignedIssues: typeof readAssignedIssues;
};

export function createSynchronizedJira(
  reads: JiraSynchronizationReads = { readApiToken, readAssignedIssues },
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
      return {
        status: "connected",
        async readTaskSuggestions() {
          const issuesReading = await reads.readAssignedIssues({ ...connection, apiToken });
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
      };
    },
  };
}
