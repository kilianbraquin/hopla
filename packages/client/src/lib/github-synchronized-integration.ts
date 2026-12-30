import { findGithubPullRequest } from "@hopla/backend/link-addresses";
import type { GithubPullRequest } from "@/lib/api";
import {
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_ICONS,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
} from "@/lib/github-pull-requests";
import { formatGithubPullRequestReference } from "@/lib/links";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

const STATUS_SIGNAL_LABELS_IN_SENTENCE: Record<GithubPullRequest["status"], string> = {
  draft: m.signal_pull_request_draft_in_sentence(),
  reviewNeeded: m.signal_pull_request_review_needed_in_sentence(),
  changesRequested: m.signal_pull_request_changes_requested_in_sentence(),
  approved: m.signal_pull_request_approved_in_sentence(),
  merged: m.signal_pull_request_merged_in_sentence(),
  closed: m.signal_pull_request_closed_in_sentence(),
};

export const GITHUB_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"github"> = {
  describeStatus: ({ status }) => ({
    label: GITHUB_PULL_REQUEST_STATUS_LABELS[status],
    className: GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[status],
    IconReplacingLogo: GITHUB_PULL_REQUEST_STATUS_ICONS[status],
  }),
  labelStatusSignalInSentence: ({ status }) => STATUS_SIGNAL_LABELS_IN_SENTENCE[status],
  signalKinds: ["status", "comments", "checks"],
  commentsSignalLabelInSentence: m.signal_pull_request_comment_in_sentence(),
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
