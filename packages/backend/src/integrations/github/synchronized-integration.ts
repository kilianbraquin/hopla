import { findGithubPullRequest } from "../../links/addresses.ts";
import type { LinkObservation } from "../../actions/link-observations.ts";
import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readPullRequestObservations } from "./pull-request-observations.ts";
import { readReviewRequestedPullRequests } from "./review-requested-pull-requests.ts";
import { readGhToken } from "./token.ts";

type GithubSynchronizationReads = {
  readGhToken: typeof readGhToken;
  readPullRequestObservations: typeof readPullRequestObservations;
  readReviewRequestedPullRequests: typeof readReviewRequestedPullRequests;
};

export function createSynchronizedGithub(
  reads: GithubSynchronizationReads = {
    readGhToken,
    readPullRequestObservations,
    readReviewRequestedPullRequests,
  },
): SynchronizedIntegration<"github", "cliMissing" | "signedOut" | "refused" | "unreachable"> {
  return {
    integrationId: "github",
    async read(activeTaskLinks) {
      // Without gh in its PATH, a reading of the token starts a login shell that rewrites the PATH
      // gh is looked for in: two readings in parallel would race on it.
      const tokenReading = await reads.readGhToken();
      if (tokenReading.status !== "found") {
        return { status: tokenReading.status };
      }

      const pullRequestLinks = activeTaskLinks.flatMap(({ id, url }) => {
        const reference = findGithubPullRequest(url);
        return reference === null ? [] : [{ linkId: id, reference }];
      });
      const [observationsReading, reviewRequestedPullRequestsReading] = await Promise.all([
        reads.readPullRequestObservations(
          tokenReading.token,
          pullRequestLinks.map(({ reference }) => reference),
        ),
        reads.readReviewRequestedPullRequests(tokenReading.token),
      ]);
      if (observationsReading.status !== "found") {
        return observationsReading;
      }
      if (reviewRequestedPullRequestsReading.status !== "found") {
        return reviewRequestedPullRequestsReading;
      }

      return {
        status: "found",
        linkObservations: pullRequestLinks.flatMap(({ linkId }, index) => {
          const observation = observationsReading.pullRequestObservations[index] ?? null;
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
        taskSuggestions: reviewRequestedPullRequestsReading.pullRequests,
      };
    },
  };
}
