import { jiraConnectionSchema } from "../../actions/jira-connection.ts";
import { findJiraIssueKey } from "../../links/addresses.ts";
import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readApiToken } from "./api-token.ts";
import { isSiteOfConnection } from "./connection.ts";
import { readIssueObservations } from "./issue-observations.ts";
import { readAssignedIssues } from "./issues.ts";

type JiraSynchronizationReads = {
  readApiToken: typeof readApiToken;
  readIssueObservations: typeof readIssueObservations;
  readAssignedIssues: typeof readAssignedIssues;
};

export function createSynchronizedJira(
  reads: JiraSynchronizationReads = { readApiToken, readIssueObservations, readAssignedIssues },
): SynchronizedIntegration<"jira", "notConnected" | "apiTokenMissing" | "refused" | "unreachable"> {
  return {
    integrationId: "jira",
    async read(activeTaskLinks, storedConnection) {
      const connection = jiraConnectionSchema.optional().parse(storedConnection);
      if (connection === undefined) {
        return { status: "notConnected" };
      }
      const apiToken = await reads.readApiToken(connection);
      if (apiToken === undefined) {
        return { status: "apiTokenMissing" };
      }
      const credentials = { ...connection, apiToken };

      // An issue of another site has a key that may name a different issue on the site of the
      // connection.
      const issueLinks = activeTaskLinks.flatMap(({ id, url }) => {
        const key = isSiteOfConnection(new URL(url).hostname, connection)
          ? findJiraIssueKey(url)
          : null;
        return key === null ? [] : [{ linkId: id, key }];
      });
      // Two tasks can have a link to the same issue.
      const issueKeys = [...new Set(issueLinks.map(({ key }) => key))];
      const observationsReading = await reads.readIssueObservations(credentials, issueKeys);
      if (observationsReading.status !== "found") {
        return observationsReading;
      }
      const assignedIssuesReading = await reads.readAssignedIssues(credentials);
      if (assignedIssuesReading.status !== "found") {
        return assignedIssuesReading;
      }

      const issueObservationsByKey = new Map(
        observationsReading.issueObservations.map((observation) => [observation.key, observation]),
      );
      return {
        status: "found",
        linkObservations: issueLinks.flatMap(({ linkId, key }) => {
          const observation = issueObservationsByKey.get(key);
          if (observation === undefined) {
            return [];
          }
          const { status, latestUnansweredCommentAt } = observation;
          return [
            { linkId, kind: "status", value: { service: "jira", ...status } },
            { linkId, kind: "comments", value: { service: "jira", latestUnansweredCommentAt } },
          ];
        }),
        taskSuggestions: assignedIssuesReading.issues.map(({ key, summary }) => ({
          url: `https://${connection.site}/browse/${key}`,
          title: summary,
        })),
      };
    },
  };
}
