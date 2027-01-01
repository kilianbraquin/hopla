import type { SynchronizedIntegration } from "../synchronized-integration.ts";
import { readReviewRequestedPullRequests } from "./review-requested-pull-requests.ts";
import { readGhToken } from "./token.ts";

type GithubSynchronizationReads = {
  readGhToken: typeof readGhToken;
  readReviewRequestedPullRequests: typeof readReviewRequestedPullRequests;
};

export function createSynchronizedGithub(
  reads: GithubSynchronizationReads = { readGhToken, readReviewRequestedPullRequests },
): SynchronizedIntegration<"github", "cliMissing" | "signedOut" | "refused" | "unreachable"> {
  return {
    integrationId: "github",
    async read() {
      const tokenReading = await reads.readGhToken();
      if (tokenReading.status !== "found") {
        return { status: tokenReading.status };
      }
      const pullRequestsReading = await reads.readReviewRequestedPullRequests(tokenReading.token);
      if (pullRequestsReading.status !== "found") {
        return pullRequestsReading;
      }
      return { status: "found", taskSuggestions: pullRequestsReading.pullRequests };
    },
  };
}
