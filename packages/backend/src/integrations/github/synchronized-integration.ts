import { findGithubPullRequest } from "../../links/addresses.ts";
import type { LinkObservation } from "../../actions/link-observations.ts";
import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readPullRequestObservations } from "./pull-request-observations.ts";

export function createSynchronizedGithub(
  readObservations: typeof readPullRequestObservations = readPullRequestObservations,
): SynchronizedIntegration<"github", "cliMissing" | "signedOut" | "refused" | "unreachable"> {
  return {
    integrationId: "github",
    async read(activeTaskLinks) {
      const pullRequestLinks = activeTaskLinks.flatMap(({ id, url }) => {
        const reference = findGithubPullRequest(url);
        return reference === null ? [] : [{ linkId: id, reference }];
      });
      const reading = await readObservations(pullRequestLinks.map(({ reference }) => reference));
      if (reading.status !== "found") {
        return reading;
      }

      return {
        status: "found",
        linkObservations: pullRequestLinks.flatMap(({ linkId }, index) => {
          const observation = reading.pullRequestObservations[index] ?? null;
          if (observation === null) {
            return [];
          }
          const { status, latestUnansweredCommentAt, checksState } = observation;
          // Without finished checks, the state they finished in last is kept.
          const checksObservations: LinkObservation[] =
            checksState === null
              ? []
              : [{ linkId, kind: "checks", value: { service: "github", state: checksState } }];
          return [
            { linkId, kind: "status", value: { service: "github", status } },
            { linkId, kind: "comments", value: { service: "github", latestUnansweredCommentAt } },
            ...checksObservations,
          ];
        }),
        taskSuggestions: [],
      };
    },
  };
}
