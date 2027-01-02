import { findGithubPullRequest } from "../../links/addresses.ts";
import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readPullRequestActivities } from "./pull-request-activity.ts";
import { readReviewRequestedPullRequests } from "./review-requested-pull-requests.ts";
import { readGhToken } from "./token.ts";

type GithubSynchronizationReads = {
  readGhToken: typeof readGhToken;
  readPullRequestActivities: typeof readPullRequestActivities;
  readReviewRequestedPullRequests: typeof readReviewRequestedPullRequests;
};

export function createSynchronizedGithub(
  reads: GithubSynchronizationReads = {
    readGhToken,
    readPullRequestActivities,
    readReviewRequestedPullRequests,
  },
): SynchronizedIntegration<"github", "cliMissing" | "signedOut" | "refused" | "unreachable"> {
  return {
    integrationId: "github",
    async connect() {
      // A reading of the token starts gh, and a login shell when gh is missing from the PATH of the
      // backend: both reads share one.
      const tokenReading = await reads.readGhToken();
      if (tokenReading.status !== "found") {
        return { status: tokenReading.status };
      }
      const { token } = tokenReading;
      return {
        status: "connected",
        async readTaskSuggestions() {
          const pullRequestsReading = await reads.readReviewRequestedPullRequests(token);
          return pullRequestsReading.status === "found"
            ? { status: "found", taskSuggestions: pullRequestsReading.pullRequests }
            : pullRequestsReading;
        },
        async readLinkActivity(followedLinks) {
          const followedPullRequests = followedLinks.flatMap(({ url, ...followedLink }) => {
            const reference = findGithubPullRequest(url);
            return reference === null ? [] : [{ ...followedLink, reference }];
          });
          return reads.readPullRequestActivities(token, followedPullRequests);
        },
      };
    },
  };
}
