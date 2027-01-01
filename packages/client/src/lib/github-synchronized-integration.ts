import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import {
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
} from "@/lib/github-pull-requests";
import { formatGithubPullRequestReference } from "@/lib/links";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const GITHUB_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"github"> = {
  describeStatus: ({ status }) => ({
    label: GITHUB_PULL_REQUEST_STATUS_LABELS[status],
    className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status],
    IconReplacingLogo: GITHUB_PULL_REQUEST_STATUS_ICONS[status],
  }),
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
