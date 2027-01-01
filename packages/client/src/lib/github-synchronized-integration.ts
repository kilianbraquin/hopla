import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import { formatGithubPullRequestReference } from "@/lib/links";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const GITHUB_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"github"> = {
  taskSuggestionKinds: [
    { kind: "reviewRequestedPullRequests", label: m.inbox_pull_requests_to_review() },
  ],
  taskSuggestionsTitle: m.inbox_pull_requests_to_review(),
  getCreatedTaskTitle: ({ url, title }) => {
    const reference = findGithubPullRequest(url);
    return reference === null
      ? title
      : m.inbox_review_task_title({ pullRequest: formatGithubPullRequestReference(reference) });
  },
};
